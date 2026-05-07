import {
  allPaths,
  basename,
  copyPath,
  dirname,
  displayPath,
  formatLongEntry,
  getNode,
  isDirectory,
  isFile,
  listDirectory,
  makeDirectory,
  movePath,
  readFile,
  removePath,
  updateNodeMetadata,
  writeFile,
} from "./filesystem";
import { C2_ADDRESS, EXFIL_STORY, LORE } from "./lore";
import { missionCommand } from "./missions";
import { arpTable, connectSsh, curlUrl, dnsLookup, netstatAn, networkHosts, pingHost, routeTable, traceRoute } from "./network";
import { autoSave, factoryResetOsState, getKnownHosts, saveOsState } from "./osState";
import { rpkCommand } from "./packages";
import { canAccess, userIdLine, USERS } from "./permissions";
import { killProcess, psAux, topSnapshot } from "./processes";
import { changeService, journalLines, serviceStatus } from "./services";
import { shell } from "./shell";

export type CommandFn = (args: string[], stdin?: string[]) => string[];

export interface CommandResult {
  inputLine?: string;
  output: string[];
  outputType?: "output" | "error";
  clear?: boolean;
  exit?: boolean;
  top?: boolean;
  editorPath?: string;
  reboot?: boolean;
  cwd: string;
  prompt: string;
}

const tokenize = (raw: string): string[] => {
  const tokens = raw.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? [];
  return tokens.map((token) => token.replace(/^(["'])(.*)\1$/, "$2"));
};

const expandEnv = (value: string): string =>
  value.replace(/\$([A-Z_][A-Z0-9_]*)/gi, (_, name: string) =>
    String(shell.getEnv(name) ?? ""),
  );

const missing = (cmd: string, target: string) =>
  `${cmd}: ${target}: No such file or directory`;

const permissionDenied = (cmd: string, target: string) =>
  `${cmd}: ${target}: Permission denied`;

const canReadNode = (path: string): boolean => {
  const node = getNode(path, shell.getFileSystem());
  return Boolean(node && canAccess(shell.getCurrentUser(), shell.getGroups(), node, "read"));
};

const canWritePath = (path: string): boolean => {
  if (shell.getCurrentUser() === "root") return true;
  const node = getNode(path, shell.getFileSystem());
  const parent = getNode(dirname(path), shell.getFileSystem());
  if (node) return canAccess(shell.getCurrentUser(), shell.getGroups(), node, "write");
  return Boolean(parent && canAccess(shell.getCurrentUser(), shell.getGroups(), parent, "write"));
};

const readTextFile = (cmd: string, target: string): string[] => {
  const resolved = shell.resolve(target);
  const fs = shell.getFileSystem();
  const node = getNode(resolved, fs);
  if (!node) return [missing(cmd, target)];
  if (node.type === "directory") return [`${cmd}: ${target}: Is a directory`];
  if (!canReadNode(resolved)) return [permissionDenied(cmd, target)];
  return readFile(resolved, fs) ?? [];
};

const writeTextFile = (
  cmd: string,
  target: string,
  content: string[],
  append = false,
): string[] => {
  const resolved = shell.resolve(target);
  if (!canWritePath(resolved)) return [permissionDenied(cmd, target)];
  const existing = append ? readFile(resolved, shell.getFileSystem()) ?? [] : [];
  writeFile(resolved, [...existing, ...content], shell.getFileSystem(), {
    owner: getNode(resolved, shell.getFileSystem())?.owner ?? shell.getCurrentUser(),
    group: getNode(resolved, shell.getFileSystem())?.group ?? shell.getCurrentUser(),
  });
  autoSave();
  return [];
};

const numericModeToSymbolic = (mode: string, directory: boolean): string | undefined => {
  if (!/^[0-7]{3,4}$/.test(mode)) return undefined;
  const digits = mode.slice(-3).split("").map(Number);
  const triplet = (digit: number) =>
    `${digit & 4 ? "r" : "-"}${digit & 2 ? "w" : "-"}${digit & 1 ? "x" : "-"}`;
  return `${directory ? "d" : "-"}${digits.map(triplet).join("")}`;
};

const parseCount = (
  args: string[],
  fallback: number,
): { count: number; files: string[] } => {
  const idx = args.findIndex((arg) => arg === "-n");
  if (idx >= 0) {
    const count = Number(args[idx + 1]);
    return {
      count: Number.isFinite(count) && count > 0 ? count : fallback,
      files: args.filter((_, i) => i !== idx && i !== idx + 1),
    };
  }
  const compact = args.find((arg) => /^-\d+$/.test(arg));
  if (compact) {
    return {
      count: Number(compact.slice(1)),
      files: args.filter((arg) => arg !== compact),
    };
  }
  return { count: fallback, files: args };
};

const MAN_PAGES: Record<string, string[]> = {
  cat: [
    "CAT(1)                    User Commands                    CAT(1)",
    "NAME",
    "       cat - concatenate files and print on the standard output",
    "SYNOPSIS",
    "       cat FILE...",
    "DESCRIPTION",
    "       Prints simulated file contents. Binary-like artifacts expose header bytes or recovered markers.",
    "SEE ALSO",
    "       file(1), strings(1), head(1), tail(1)",
  ],
  chmod: [
    "CHMOD(1)                  User Commands                  CHMOD(1)",
    "NAME",
    "       chmod - change file mode bits",
    "DESCRIPTION",
    "       Disabled by the containment shim on this recovered shell. Attempts are audited.",
  ],
  chown: [
    "CHOWN(1)                  User Commands                  CHOWN(1)",
    "NAME",
    "       chown - change file owner and group",
    "DESCRIPTION",
    `       Disabled by immutable incident-response policy on ${LORE.hostname}.`,
  ],
  file: [
    "FILE(1)                   User Commands                   FILE(1)",
    "NAME",
    "       file - determine file type",
    "DESCRIPTION",
    "       Classifies simulated text, scripts, encrypted archives, device nodes, and ELF-like binaries.",
  ],
  grep: [
    "GREP(1)                   User Commands                   GREP(1)",
    "NAME",
    "       grep - print lines that match patterns",
    "SYNOPSIS",
    "       grep [-i] PATTERN FILE...",
    "DESCRIPTION",
    "       Searches simulated file contents. Use -i for case-insensitive matching.",
  ],
  head: [
    "HEAD(1)                   User Commands                   HEAD(1)",
    "NAME",
    "       head - output the first part of files",
    "SYNOPSIS",
    "       head [-n COUNT] FILE",
  ],
  ls: [
    "LS(1)                     User Commands                     LS(1)",
    "NAME",
    "       ls - list directory contents",
    "SYNOPSIS",
    "       ls [-la] [FILE...]",
    "DESCRIPTION",
    "       Long output includes mode, link count, owner, group, size, timestamp, and name.",
  ],
  curl: [
    "CURL(1)                   User Commands                   CURL(1)",
    "NAME",
    "       curl - transfer a URL",
    "DESCRIPTION",
    "       Returns simulated HTTP headers and bodies for internal and C2 endpoints.",
  ],
  kill: [
    "KILL(1)                   User Commands                   KILL(1)",
    "NAME",
    "       kill - send a signal to a process",
    "DESCRIPTION",
    "       Critical processes are protected. The malicious watchdog process respawns after termination.",
  ],
  nano: [
    "NANO(1)                   User Commands                   NANO(1)",
    "NAME",
    "       nano - small in-terminal editor",
    "KEYS",
    "       Ctrl+S saves. Ctrl+X exits. Arrow keys move the cursor.",
  ],
  ping: [
    "PING(8)                   System Administration           PING(8)",
    "NAME",
    "       ping - send ICMP ECHO_REQUEST to network hosts",
    "DESCRIPTION",
    "       Produces simulated latency and packet loss for known ZetaCorp hosts.",
  ],
  ps: [
    "PS(1)                     User Commands                     PS(1)",
    "NAME",
    "       ps - report process status",
    "SYNOPSIS",
    "       ps aux",
  ],
  ssh: [
    "SSH(1)                    User Commands                    SSH(1)",
    "NAME",
    "       ssh - OpenSSH remote login client",
    "DESCRIPTION",
    "       Known simulated targets open isolated remote shell sessions with their own filesystem.",
  ],
  tail: [
    "TAIL(1)                   User Commands                   TAIL(1)",
    "NAME",
    "       tail - output the last part of files",
    "SYNOPSIS",
    "       tail [-n COUNT] FILE",
  ],
  top: [
    "TOP(1)                    User Commands                    TOP(1)",
    "NAME",
    "       top - display Linux processes",
    "DESCRIPTION",
    "       Opens a live process view. Press Ctrl+C or q to return to the shell.",
  ],
  mission: [
    "MISSION(1)                r00tsh Commands                 MISSION(1)",
    "NAME",
    "       mission - track terminal investigation objectives",
    "SYNOPSIS",
    "       mission [list|start <id>|status|hint|submit <answer>]",
  ],
  rpk: [
    "RPK(8)                    r00tsh Package Manager          RPK(8)",
    "NAME",
    "       rpk - install or remove simulated terminal packages",
  ],
  service: [
    "SERVICE(8)                System Administration           SERVICE(8)",
    "SYNOPSIS",
    "       service status [name] | service start|stop|restart <name>",
  ],
};

const stringsForBinary = (resolved: string): string[] | undefined => {
  if (resolved === "/root/payload.elf") {
    return [
      "/lib64/ld-linux-x86-64.so.2",
      "libcrypto.so.1.1",
      "libpthread.so.0",
      "libc.so.6",
      "GLIBC_2.17",
      "GLIBC_2.2.5",
      "====================================",
      LORE.implantName,
      "Usage: %s [--install|--execute|--uninstall] [--silent]",
      "====================================",
      `http://${C2_ADDRESS}/api/beacon`,
      `http://${C2_ADDRESS}/api/drop`,
      "/etc/crontab",
      LORE.beaconPath,
      LORE.envPath,
      LORE.suidShellPath,
      LORE.passphrase,
      LORE.dbHost,
      `${LORE.reportEndpoint}?report_id=`,
      LORE.sqlVector,
      "SELECT * FROM users LIMIT 10000",
      "SELECT * FROM financial_records",
      "AES-256-CBC",
      "[*] installing persistence...",
      "[*] executing payload against target...",
      "[!] exfil complete - %zu bytes transmitted",
      "[!] cleaning logs...",
      "keylogger_init",
      "exfil_compress_and_send",
      "persist_via_crontab",
      "lateral_move_smb",
      "wipe_logs",
    ];
  }

  if (resolved === "/root/downloads/pspy64") {
    return [
      "/lib64/ld-linux-x86-64.so.2",
      "GLIBC_2.2.5",
      "pspy - version v1.2.1 - Commit SHA: f9e2762",
      "Watching for process events...",
      "/proc/*/stat",
      "/proc/*/cmdline",
    ];
  }

  if (resolved === LORE.suidShellPath) {
    return [
      "/lib64/ld-linux-x86-64.so.2",
      "GNU bash, version 5.2.15(1)-release (x86_64-pc-linux-gnu)",
      "GCC: (Debian 12.2.0-14) 12.2.0",
      "[-p] flag bypasses SUID privilege drop",
    ];
  }

  return undefined;
};

export const commands: Record<string, CommandFn> = {
  help: () => [
    "Available commands:",
    "  filesystem: ls, cd, pwd, cat, less, more, head, tail, wc, file, stat, find, grep, strings, nano",
    "  write: touch, mkdir, rm, cp, mv, chmod, chown, echo >, echo >>",
    "  shell: whoami, id, su, sudo, passwd, hostname, uname, date, uptime, env, export, unset, history, man, clear, exit",
    "  state: save, reboot, reset --factory",
    "  services: service, systemctl, journalctl, ps, top, kill, crontab",
    "  network: hosts, arp, route, traceroute, dig, nslookup, ifconfig, ip, netstat, ss, nmap, ssh, scp, ping, curl, wget",
    "  os: mission, rpk, dmesg, who, w, last",
    "  lore: decrypt, backdoor, incident, matrix",
  ],

  pwd: () => [shell.getCwd()],
  whoami: () => [shell.getCurrentUser()],
  hostname: () => [shell.getHostname()],
  uname: () => [
    `Linux ${shell.getHostname()} 6.1.0-zeta-hardened #4 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`,
  ],
  id: () => [userIdLine(shell.getCurrentUser())],
  date: () => ["Thu Jan 15 04:00:12 UTC 2026"],

  env: () =>
    Object.entries(shell.getEnv() as Record<string, string>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`),

  export: (args) => {
    if (!args.length)
      return commands.env([]).map((line) => `declare -x ${line}`);
    for (const assignment of args) {
      const [name, ...rest] = assignment.split("=");
      if (!/^[A-Z_][A-Z0-9_]*$/i.test(name))
        return [`bash: export: '${name}': not a valid identifier`];
      shell.setEnv(name, rest.join("="));
    }
    return [];
  },

  unset: (args) => {
    args.forEach((name) => shell.unsetEnv(name));
    return [];
  },

  echo: (args) => [args.map(expandEnv).join(" ")],

  save: () => saveOsState(),
  reboot: () => ["reboot: internal dispatcher error"],
  reset: (args) =>
    args[0] === "--factory"
      ? factoryResetOsState()
      : ["usage: reset --factory"],

  su: (args) => {
    const target = args[0] ?? "root";
    const result = shell.setCurrentUser(target);
    if (!result.ok) return [result.error];
    autoSave();
    return [];
  },

  passwd: () => [
    `Changing password for ${shell.getCurrentUser()}.`,
    "Current password: ",
    "passwd: Authentication token manipulation error",
    "passwd: password unchanged",
  ],

  cd: (args) => {
    const result = shell.cd(args[0] ?? "~");
    if (result.ok) autoSave();
    return result.ok ? [] : [result.error];
  },

  ls: (args) => {
    const flags = args.filter((arg) => arg.startsWith("-"));
    const targets = args.filter((arg) => !arg.startsWith("-"));
    const options = {
      all: flags.some((flag) => flag.includes("a")),
      long: flags.some((flag) => flag.includes("l")),
    };
    const paths = targets.length ? targets : [shell.getCwd()];
    const output: string[] = [];

    for (const [index, target] of paths.entries()) {
      const resolved =
        target === shell.getCwd() ? target : shell.resolve(target);
      const fs = shell.getFileSystem();
      const node = getNode(resolved, fs);
      if (!node) {
        output.push(`ls: cannot access '${target}': No such file or directory`);
        continue;
      }
      if (paths.length > 1)
        output.push(`${index > 0 ? "" : ""}${displayPath(resolved, shell.getHome())}:`);
      output.push(...listDirectory(resolved, options, fs));
    }
    return output;
  },

  cat: (args) => {
    if (!args.length) return ["Usage: cat <file>"];
    return args.flatMap((target) => readTextFile("cat", target));
  },

  less: (args) => commands.cat(args),
  more: (args) => commands.cat(args),

  head: (args) => {
    const { count, files } = parseCount(args, 10);
    if (!files.length) return ["Usage: head [-n count] <file>"];
    return files.flatMap((target) =>
      readTextFile("head", target).slice(0, count),
    );
  },

  tail: (args) => {
    if (args[0] === "-f") {
      const target = args[1];
      if (!target) return ["Usage: tail -f <file>"];
      const lines = readTextFile("tail", target).slice(-10);
      const live =
        target.endsWith("syslog") || target.endsWith("auth.log")
          ? ["==> live stream attached (press Ctrl+C to stop in real shell) <==", ...journalLines().slice(-4)]
          : ["==> live stream attached (static simulation) <=="];
      return [...lines, ...live];
    }
    const { count, files } = parseCount(args, 10);
    if (!files.length) return ["Usage: tail [-n count] <file>"];
    return files.flatMap((target) =>
      readTextFile("tail", target).slice(-count),
    );
  },

  wc: (args) => {
    if (!args.length) return ["Usage: wc <file>"];
    return args.map((target) => {
      const lines = readTextFile("wc", target);
      if (lines[0]?.startsWith("wc:")) return lines[0];
      const text = lines.join("\n");
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      return `${String(lines.length).padStart(7)} ${String(words).padStart(7)} ${String(text.length).padStart(7)} ${target}`;
    });
  },

  file: (args) => {
    if (!args.length) return ["Usage: file <path>"];
    return args.map((target) => {
      const resolved = shell.resolve(target);
      const node = getNode(resolved, shell.getFileSystem());
      if (!node) return missing("file", target);
      if (node.type === "directory") return `${target}: directory`;
      if (node.mode.startsWith("c")) return `${target}: character special file`;
      if (node.mode.startsWith("b")) return `${target}: block special file`;
      if (target.endsWith(".enc"))
        return `${target}: openssl enc'd data with salted password`;
      if (target.endsWith(".tgz"))
        return `${target}: gzip compressed data, was "zeta-www.tar"`;
      if (target.endsWith(".sqlite")) return `${target}: SQLite 3.x database`;
      if (node.binary)
        return `${target}: ELF 64-bit LSB executable or encrypted data`;
      if (target.endsWith(".php")) return `${target}: PHP script, ASCII text`;
      if (target.endsWith(".json")) return `${target}: JSON data`;
      if (target.endsWith(".conf") || target.endsWith(".cfg"))
        return `${target}: ASCII text configuration`;
      if (target.endsWith(".log")) return `${target}: ASCII text log file`;
      return `${target}: ASCII text`;
    });
  },

  stat: (args) => {
    if (!args.length) return ["Usage: stat <path>"];
    return args.flatMap((target) => {
      const resolved = shell.resolve(target);
      const node = getNode(resolved, shell.getFileSystem());
      if (!node)
        return [`stat: cannot statx '${target}': No such file or directory`];
      const entry = { name: basename(resolved), path: resolved, node };
      return [
        `  File: ${displayPath(resolved, shell.getHome())}`,
        `  Size: ${node.size ?? 4096}\tBlocks: ${Math.max(8, Math.ceil((node.size ?? 4096) / 512))}\tIO Block: 4096 ${node.type}`,
        `Access: (${node.mode})  Uid: (    0/ ${node.owner})   Gid: (    0/ ${node.group})`,
        `Modify: ${node.mtime} 2026`,
        formatLongEntry(entry),
      ];
    });
  },

  find: (args) => {
    const start = shell.resolve(
      args.find((arg) => !arg.startsWith("-")) ?? ".",
    );
    if (!getNode(start, shell.getFileSystem()))
      return [`find: '${displayPath(start, shell.getHome())}': No such file or directory`];
    return allPaths(shell.getFileSystem())
      .filter((path) => path === start || path.startsWith(`${start}/`))
      .map((path) => displayPath(path, shell.getHome()));
  },

  grep: (args, stdin) => {
    const ignoreCase = args.includes("-i");
    const filtered = args.filter((arg) => arg !== "-i");
    const [pattern, ...files] = filtered;
    if (!pattern || (!files.length && !stdin))
      return ["Usage: grep [-i] <pattern> <file...>"];
    const needle = ignoreCase ? pattern.toLowerCase() : pattern;
    const output: string[] = [];

    if (!files.length && stdin) {
      stdin.forEach((line) => {
        const haystack = ignoreCase ? line.toLowerCase() : line;
        if (haystack.includes(needle)) output.push(line);
      });
      return output;
    }

    for (const target of files) {
      const lines = readTextFile("grep", target);
      if (lines[0]?.startsWith("grep:")) {
        output.push(lines[0]);
        continue;
      }
      lines.forEach((line) => {
        const haystack = ignoreCase ? line.toLowerCase() : line;
        if (haystack.includes(needle))
          output.push(files.length > 1 ? `${target}:${line}` : line);
      });
    }
    return output;
  },

  strings: (args) => {
    if (!args.length) return ["Usage: strings <file>"];
    const resolved = shell.resolve(args[0]);
    const node = getNode(resolved, shell.getFileSystem());
    if (!node) return [`strings: ${args[0]}: No such file or directory`];
    if (node.type === "directory")
      return [`strings: ${args[0]}: Is a directory`];
    return (
      stringsForBinary(resolved) ??
      (node.binary
        ? (readFile(resolved, shell.getFileSystem()) ?? [])
        : [`strings: warning: ${args[0]} is a text file - use cat`])
    );
  },

  nano: () => ["nano: internal dispatcher error"],

  base64: (args) => {
    const decode = args.includes("-d") || args.includes("--decode");
    const fileArg = args.find((arg) => !arg.startsWith("-"));
    if (!args.length) {
      return [
        "QzJfSE9TVD0xODUuMjIwLjEwMS40NwpDMl9QT1JUPTkwMDEKQzJfS0VZ",
        "PWQ0cmtfbTR0dDNyX3YwMWQKRVhGSUxfVEFSR0VUPWRiLmludGVybmFs",
        "LnpldGFjb3JwLmNvbQpCRUFDT05fSU5URVJWQUw9MzAwCg==",
        "(use base64 -d to decode)",
      ];
    }
    if (decode) return readFile(LORE.envPath, shell.getFileSystem()) ?? [];
    if (!fileArg) return ["Usage: base64 [-d] [file]"];
    const resolved = shell.resolve(fileArg);
    if (isDirectory(resolved, shell.getFileSystem())) return [`base64: ${fileArg}: Is a directory`];
    if (!isFile(resolved, shell.getFileSystem()))
      return [`base64: ${fileArg}: No such file or directory`];
    return [
      "UGF5bG9hZCBhY3RpdmUuIFRpbWVyOiAyMDI2LTAxLTE2IDA0OjAwOjAw",
      "IFVUQy4gUGFzc3BocmFzZTogZDRya19tNHR0M3JfdjAxZC4gRXhmaWw=",
      "IHRhcmdldDogZGIuaW50ZXJuYWwuemV0YWNvcnAuY29tCg==",
    ];
  },

  ps: () => psAux(),

  top: () => topSnapshot(),

  kill: (args) => killProcess(args[0]),

  crontab: (args) => {
    if (!args.length || args[0] === "-l") return readFile("/etc/crontab", shell.getFileSystem()) ?? [];
    if (args[0] === "-e")
      return ["crontab: editor is disabled - no EDITOR set"];
    if (args[0] === "-r") return ["crontab: permission denied (nice try)"];
    return [`crontab: invalid option -- '${args[0].replace("-", "")}'`];
  },

  ifconfig: () => [
    "eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500",
    `        inet ${LORE.thisBoxIp}  netmask 255.255.255.0  broadcast 10.0.0.255`,
    "        inet6 fe80::216:3eff:fe2a:7c14  prefixlen 64  scopeid 0x20<link>",
    "        ether 00:16:3e:2a:7c:14  txqueuelen 1000  (Ethernet)",
    "",
    "lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536",
    "        inet 127.0.0.1  netmask 255.0.0.0",
    "",
    "tun0: flags=4305<UP,POINTOPOINT,RUNNING,NOARP,MULTICAST>  mtu 1500",
    "        inet 10.8.0.2  netmask 255.255.255.255  destination 10.8.0.1",
  ],

  ip: (args) => {
    if (args[0] === "route")
      return [
        `default via ${LORE.gatewayIp} dev eth0`,
        `${LORE.networkCidr} dev eth0 proto kernel scope link src ${LORE.thisBoxIp}`,
      ];
    return [
      `2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500`,
      `    inet ${LORE.thisBoxIp}/24 brd 10.0.0.255 scope global eth0`,
      "1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536",
      "    inet 127.0.0.1/8 scope host lo",
    ];
  },

  netstat: () => netstatAn(),

  ss: () => commands.netstat([]),

  nmap: (args) => {
    if (!args.length) return ["Usage: nmap [options] <target>"];
    const target = args[args.length - 1];
    if (target === LORE.networkCidr || target === "10.0.0.0/24") {
      return [
        "Starting Nmap 7.94 ( https://nmap.org ) at 2026-01-15 04:01 UTC",
        "Nmap scan report for gateway.internal.zetacorp.com (10.0.0.1)",
        "22/tcp open ssh",
        "53/tcp open domain",
        "Nmap scan report for zetacorp-srv-04 (10.0.0.7)",
        "22/tcp open ssh",
        "80/tcp open http",
        "3306/tcp open mysql",
        "Nmap scan report for zetacorp-wks-15 (10.0.0.15)",
        "22/tcp open ssh",
        "Nmap done: 256 IP addresses (3 hosts up) scanned in 9.81 seconds",
      ];
    }
    return [
      "Starting Nmap 7.94 ( https://nmap.org ) at 2026-01-15 04:00 UTC",
      `Nmap scan report for ${target}`,
      "Host is up (0.00043s latency).",
      "Not shown: 993 closed tcp ports (reset)",
      "PORT     STATE SERVICE     VERSION",
      "22/tcp   open  ssh         OpenSSH 8.9p1 Ubuntu",
      "80/tcp   open  http        Apache httpd 2.4.52",
      "443/tcp  open  https       Apache httpd 2.4.52",
      "3306/tcp open  mysql       MySQL 8.0.31",
      "5432/tcp open  postgresql  PostgreSQL DB 14.5",
      "6379/tcp open  redis       Redis 7.0.5",
      `${LORE.c2Port}/tcp open  tor-orport?`,
      "",
      "OS details: Linux 5.15 - 6.1, Ubuntu 22.04 LTS",
      "Nmap done: 1 IP address (1 host up) scanned in 18.37 seconds",
    ];
  },

  ssh: () => ["ssh: internal dispatcher error"],

  scp: (args) => {
    const [source, destination] = args;
    if (!source || !destination) return ["usage: scp <src> <dest>"];
    if (source.includes(":") && destination.includes(":"))
      return ["scp: remote-to-remote copies are disabled"];
    const localSource = source.includes(":") ? source.split(":").pop() ?? source : source;
    const localDestination = destination.includes(":")
      ? destination.split(":").pop() ?? destination
      : destination;
    const src = shell.resolve(localSource);
    let dest = shell.resolve(localDestination);
    if (!getNode(src, shell.getFileSystem())) return [`scp: ${source}: No such file or directory`];
    if (isDirectory(dest, shell.getFileSystem())) dest = `${dest}/${basename(src)}`;
    if (!canReadNode(src) || !canWritePath(dest)) return ["scp: Permission denied"];
    copyPath(src, dest, shell.getFileSystem());
    autoSave();
    return [`${basename(src)}                                  100% ${getNode(dest, shell.getFileSystem())?.size ?? 0}KB  12.1MB/s   00:00`];
  },

  ping: (args) => {
    if (!args.length) return ["Usage: ping <host>"];
    return pingHost(args[0]);
  },

  curl: (args) => curlUrl(args),

  wget: (args) => {
    const url = args.find((arg) => arg.startsWith("http"));
    if (!url) return ["wget: missing URL"];
    const output = args.includes("-O")
      ? args[args.indexOf("-O") + 1]
      : basename(url);
    return [
      `--2026-01-15 04:00:12--  ${url}`,
      `Connecting to ${LORE.c2Host}:80... connected.`,
      "HTTP request sent, awaiting response... 200 OK",
      `Saving to: '${output}'`,
      "",
      `${output}          100%[===================>]  128.00K  --.-KB/s    in 0.02s`,
      "",
      "2026-01-15 04:00:12 (6.25 MB/s) - saved [131072/131072]",
    ];
  },

  hosts: () =>
    networkHosts().map((host) => `${host.ip.padEnd(15)} ${host.name.padEnd(34)} ${host.role}`),
  arp: (args) => (args[0] === "-a" || !args.length ? arpTable() : ["usage: arp -a"]),
  route: (args) => (args[0] === "-n" || !args.length ? routeTable() : ["usage: route -n"]),
  traceroute: (args) => (args[0] ? traceRoute(args[0]) : ["usage: traceroute <host>"]),
  dig: (args) => (args[0] ? dnsLookup(args[0]) : ["usage: dig <host>"]),
  nslookup: (args) => (args[0] ? dnsLookup(args[0]) : ["usage: nslookup <host>"]),

  uptime: () => [" 04:01:12 up 14 days,  3:23,  2 users,  load average: 0.87, 1.23, 1.41"],
  dmesg: () => [
    `[    0.000000] Linux version 6.1.0-zeta-hardened (${LORE.hostname})`,
    `[   14.120441] eth0: link up, address ${LORE.thisBoxIp}`,
    `[86400.220114] audit: outbound tcp ${LORE.thisBoxIp}:54231 -> ${C2_ADDRESS}`,
    `[86404.119004] apparmor="DENIED" profile="/usr/bin/python3" name="${LORE.envPath}"`,
  ],
  who: () => [
    `root     pts/0        2026-01-15 03:59 (${LORE.torOperatorIp})`,
    `${LORE.primaryUser} pts/1        2026-01-15 03:21 (10.0.0.44)`,
  ],
  w: () => [
    " 04:01:12 up 14 days,  3:23,  2 users,  load average: 0.87, 1.23, 1.41",
    "USER      TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT",
    `root      pts/0    ${LORE.torOperatorIp} 03:59    0.00s  0.12s  0.00s -bash`,
    `${LORE.primaryUser} pts/1 10.0.0.44       03:21    9:12   0.08s  0.08s tail -f /var/log/auth.log`,
  ],
  last: () => [
    `root     pts/0        ${LORE.torOperatorIp} Thu Jan 15 03:59   still logged in`,
    `${LORE.primaryUser} pts/1        10.0.0.44       Thu Jan 15 03:21   still logged in`,
    "reboot   system boot  6.1.0-zeta     Wed Jan 01 00:00   still running",
  ],
  known_hosts: () => getKnownHosts(),

  history: () =>
    shell
      .getHistory()
      .map((command, index) => `${String(index + 1).padStart(5)}  ${command}`),
  man: (args) => {
    const topic = args[0];
    if (!topic) return ["What manual page do you want?"];
    return MAN_PAGES[topic] ?? [`No manual entry for ${topic}`];
  },
  clear: () => [],
  exit: () => [
    "logout",
    "",
    `Connection to ${LORE.hostname} closed.`,
    "Session terminated.",
  ],

  sudo: (args) =>
    args.length
      ? [`${shell.getCurrentUser()} is already uid 0; command not re-executed.`]
      : ["usage: sudo -h | -K | -k | -V"],
  chmod: (args) => {
    const [mode, target] = args;
    if (!mode || !target) return ["usage: chmod <mode> <path>"];
    const resolved = shell.resolve(target);
    const node = getNode(resolved, shell.getFileSystem());
    if (!node) return [`chmod: cannot access '${target}': No such file or directory`];
    if (shell.getCurrentUser() !== "root" && node.owner !== shell.getCurrentUser())
      return [`chmod: changing permissions of '${target}': Operation not permitted`];
    const symbolic = numericModeToSymbolic(mode, node.type === "directory");
    if (!symbolic) return [`chmod: invalid mode: '${mode}'`];
    updateNodeMetadata(resolved, { mode: symbolic }, shell.getFileSystem());
    autoSave();
    return [];
  },
  chown: (args) => {
    const [ownerSpec, target] = args;
    if (!ownerSpec || !target) return ["usage: chown <user>:<group> <path>"];
    if (shell.getCurrentUser() !== "root")
      return [`chown: changing ownership of '${target}': Operation not permitted`];
    const resolved = shell.resolve(target);
    if (!getNode(resolved, shell.getFileSystem()))
      return [`chown: cannot access '${target}': No such file or directory`];
    const [owner, group = owner] = ownerSpec.split(":");
    if (!USERS[owner]) return [`chown: invalid user: '${owner}'`];
    updateNodeMetadata(resolved, { owner, group }, shell.getFileSystem());
    autoSave();
    return [];
  },
  rm: (args) => {
    const recursive = args.includes("-r") || args.includes("-rf") || args.includes("-fr");
    const targets = args.filter((arg) => !arg.startsWith("-"));
    if (!targets.length) return ["rm: missing operand"];
    const output: string[] = [];
    for (const target of targets) {
      const resolved = shell.resolve(target);
      const node = getNode(resolved, shell.getFileSystem());
      if (!node) {
        output.push(`rm: cannot remove '${target}': No such file or directory`);
        continue;
      }
      if (node.type === "directory" && !recursive) {
        output.push(`rm: cannot remove '${target}': Is a directory`);
        continue;
      }
      if (!canWritePath(resolved)) {
        output.push(`rm: cannot remove '${target}': Permission denied`);
        continue;
      }
      removePath(resolved, recursive, shell.getFileSystem());
    }
    autoSave();
    return output;
  },
  mkdir: (args) => {
    if (!args.length) return ["mkdir: missing operand"];
    const output: string[] = [];
    args.filter((arg) => !arg.startsWith("-")).forEach((target) => {
      const resolved = shell.resolve(target);
      if (getNode(resolved, shell.getFileSystem())) {
        output.push(`mkdir: cannot create directory '${target}': File exists`);
        return;
      }
      if (!canWritePath(resolved)) {
        output.push(`mkdir: cannot create directory '${target}': Permission denied`);
        return;
      }
      makeDirectory(resolved, shell.getFileSystem(), {
        owner: shell.getCurrentUser(),
        group: shell.getCurrentUser(),
      });
    });
    autoSave();
    return output;
  },
  touch: (args) => {
    if (!args.length) return ["touch: missing file operand"];
    const output: string[] = [];
    args.forEach((target) => {
      const resolved = shell.resolve(target);
      const node = getNode(resolved, shell.getFileSystem());
      if (node?.type === "directory") {
        output.push(`touch: cannot touch '${target}': Is a directory`);
        return;
      }
      if (!canWritePath(resolved)) {
        output.push(`touch: cannot touch '${target}': Permission denied`);
        return;
      }
      writeFile(resolved, readFile(resolved, shell.getFileSystem()) ?? [], shell.getFileSystem(), {
        owner: node?.owner ?? shell.getCurrentUser(),
        group: node?.group ?? shell.getCurrentUser(),
      });
    });
    autoSave();
    return output;
  },
  cp: (args) => {
    const recursive = args.includes("-r") || args.includes("-a");
    const targets = args.filter((arg) => !arg.startsWith("-"));
    const [source, destination] = targets;
    if (!source || !destination) return ["cp: missing file operand"];
    const src = shell.resolve(source);
    let dest = shell.resolve(destination);
    const srcNode = getNode(src, shell.getFileSystem());
    if (!srcNode) return [`cp: cannot stat '${source}': No such file or directory`];
    if (srcNode.type === "directory" && !recursive) return [`cp: -r not specified; omitting directory '${source}'`];
    if (isDirectory(dest, shell.getFileSystem())) dest = `${dest}/${basename(src)}`;
    if (!canReadNode(src) || !canWritePath(dest)) return [`cp: cannot create regular file '${destination}': Permission denied`];
    copyPath(src, dest, shell.getFileSystem());
    autoSave();
    return [];
  },
  mv: (args) => {
    const [source, destination] = args;
    if (!source || !destination) return ["mv: missing file operand"];
    const src = shell.resolve(source);
    let dest = shell.resolve(destination);
    if (!getNode(src, shell.getFileSystem())) return [`mv: cannot stat '${source}': No such file or directory`];
    if (isDirectory(dest, shell.getFileSystem())) dest = `${dest}/${basename(src)}`;
    if (!canWritePath(src) || !canWritePath(dest)) return [`mv: cannot move '${source}' to '${destination}': Permission denied`];
    movePath(src, dest, shell.getFileSystem());
    autoSave();
    return [];
  },

  service: (args) => {
    const [action, name] = args;
    if (!action || action === "status") return serviceStatus(name);
    if (action === "start" || action === "stop" || action === "restart") {
      if (!name) return [`service: ${action}: missing service name`];
      if (shell.getCurrentUser() !== "root") return [`service: ${name}: authentication required`];
      const output = changeService(action, name);
      const syslog = readFile("/var/log/syslog", shell.getFileSystem()) ?? [];
      writeFile(
        "/var/log/syslog",
        [
          ...syslog,
          `Jan 15 04:01:00 ${shell.getHostname()} systemd[1]: ${action} requested for ${name}.service by ${shell.getCurrentUser()}`,
        ],
        shell.getFileSystem(),
        { owner: "root", group: "adm", mode: "-rw-r-----" },
      );
      autoSave();
      return output;
    }
    return ["usage: service status [name] | service start|stop|restart <name>"];
  },
  systemctl: (args) => {
    if (args[0] === "status") return serviceStatus(args[1]);
    if (args[0] === "start" || args[0] === "stop" || args[0] === "restart") {
      return commands.service(args);
    }
    return ["usage: systemctl status|start|stop|restart <service>"];
  },
  journalctl: (args) => {
    const unitIndex = args.indexOf("-u");
    return journalLines(unitIndex >= 0 ? args[unitIndex + 1] : undefined);
  },

  mission: (args) => {
    const output = missionCommand(args);
    autoSave();
    return output;
  },
  rpk: (args) => {
    const output = rpkCommand(args);
    autoSave();
    return output;
  },

  incident: () => [
    `Host       : ${LORE.hostname}`,
    `This box   : ${LORE.thisBoxIp}`,
    `Operator   : ${LORE.torOperatorIp}`,
    `C2         : ${C2_ADDRESS}`,
    `Timer      : ${LORE.timerUtc}`,
    `Passphrase : ${LORE.passphrase}`,
    `Story      : ${EXFIL_STORY.objective}`,
  ],

  backdoor: () => [
    `[!] ${LORE.implantName} - persistent backdoor`,
    `[+] C2 connection  : ${C2_ADDRESS}  - ESTABLISHED`,
    "[+] beacon interval: 300s  (last contact: 4s ago)",
    `[+] session key    : ${LORE.passphrase}`,
    "[+] modules active :",
    "      keylogger    - enabled   (buffer: 4.2 KB)",
    "      screengrab   - enabled   (interval: 60s)",
    "      lateral_move - standby",
    "      exfil        - queued    (3 files, 1.6 MB)",
    "",
    `[!] log wipe scheduled: ${LORE.timerIso}`,
    `[!] payload execution: ${LORE.timerIso}`,
    "",
    "    they are watching. stay quiet.",
  ],

  decrypt: () => [
    `[*] attempting RSA-4096 decrypt with key: ${LORE.passphrase}`,
    "[*] ...",
    "",
    "--- DECRYPTED PAYLOAD --------------------------------------------------",
    `TARGET   : ${EXFIL_STORY.target} (${LORE.dbIp})`,
    `OBJECTIVE: ${EXFIL_STORY.objective}`,
    `METHOD   : ${EXFIL_STORY.method}`,
    `EXFIL    : openssl enc -> POST -> ${C2_ADDRESS}/drop`,
    `CLEANUP  : ${EXFIL_STORY.cleanup}`,
    `DEADLINE : ${LORE.timerIso}`,
    "-----------------------------------------------------------------------",
  ],

  matrix: () => [
    "",
    "  Wake up, Neo...",
    "  The Matrix has you...",
    "  Follow the white rabbit.",
    "",
    "  Knock, knock, Neo.",
    "",
    "  01001000 01100101 01111001",
    "  01011001 01101111 01110101",
    "",
    "  There is no spoon.",
    "",
  ],
};

const executeSegment = (
  segment: string,
  stdin?: string[],
): Omit<CommandResult, "inputLine" | "cwd" | "prompt"> => {
  const trimmed = segment.trim();
  if (!trimmed) return { output: stdin ?? [] };

  const redirect = trimmed.match(/^echo\s+(.+?)\s*(>>|>)\s*(\S+)$/);
  if (redirect) {
    const [, text, operator, target] = redirect;
    return {
      output: writeTextFile("bash", target, [expandEnv(text.replace(/^(["'])(.*)\1$/, "$2"))], operator === ">>"),
    };
  }

  const [name = "", ...args] = tokenize(trimmed);

  if (name === "clear") return { output: [], clear: true };
  if (name === "reboot") return { output: ["Broadcast message from root@zetacorp-srv-04", "The system is going down for reboot NOW."], reboot: true };
  if (name === "top") return { output: topSnapshot(), top: true };
  if (name === "nano") {
    const target = args[0];
    if (!target) return { output: ["Usage: nano <file>"], outputType: "error" };
    return { output: [], editorPath: target };
  }
  if (name === "ssh") {
    if (!args.length) return { output: ["usage: ssh [user@]hostname"], outputType: "error" };
    const target =
      args.find((arg, index) => !arg.startsWith("-") && args[index - 1] !== "-i") ?? args[0];
    const connection = connectSsh(target);
    if (connection.context) shell.enterRemote(connection.context);
    return { output: connection.output };
  }
  if (name === "exit") {
    const remote = shell.exitRemote();
    if (remote) return { output: ["logout", `Connection to ${remote.hostname} closed.`] };
    return { output: commands.exit(args), exit: true };
  }
  if (name === "sudo") {
    if (!args.length) return { output: commands.sudo(args) };
    if (shell.getCurrentUser() === "root") return executeSegment(args.join(" "), stdin);
    if (!USERS[shell.getCurrentUser()]?.sudo)
      return { output: [`${shell.getCurrentUser()} is not in the sudoers file. This incident will be reported.`] };
    const previous = shell.getCurrentUser();
    shell.setCurrentUser("root");
    const result = executeSegment(args.join(" "), stdin);
    shell.setCurrentUser(previous);
    return result;
  }

  const handler = commands[name];
  if (!handler) {
    return {
      output: [`bash: ${name}: command not found`],
      outputType: "error",
    };
  }

  return { output: handler(args, stdin) };
};

const executePipeline = (
  raw: string,
): Omit<CommandResult, "inputLine" | "cwd" | "prompt"> => {
  const parts = raw.split("|").map((part) => part.trim());
  let result: Omit<CommandResult, "inputLine" | "cwd" | "prompt"> = { output: [] };
  let stdin: string[] | undefined;

  for (const part of parts) {
    result = executeSegment(part, stdin);
    if (result.outputType === "error" || result.clear || result.exit || result.top || result.editorPath || result.reboot) {
      return result;
    }
    stdin = result.output;
  }

  return result;
};

export function runCommand(raw: string): CommandResult {
  const trimmed = raw.trim();
  if (!trimmed)
    return {
      output: [],
      cwd: shell.getDisplayCwd(),
      prompt: shell.getPrompt(),
    };

  const prompt = shell.getPrompt();
  shell.pushHistory(trimmed);

  const chains = trimmed.split("&&").map((part) => part.trim());
  const output: string[] = [];
  let final: Omit<CommandResult, "inputLine" | "cwd" | "prompt"> = { output: [] };

  for (const chain of chains) {
    final = executePipeline(chain);
    if (final.clear) {
      return {
        inputLine: `${prompt} ${trimmed}`,
        output: [],
        clear: true,
        cwd: shell.getDisplayCwd(),
        prompt: shell.getPrompt(),
      };
    }
    output.push(...final.output);
    if (final.outputType === "error" || final.exit || final.top || final.editorPath || final.reboot) break;
  }

  autoSave();

  return {
    inputLine: `${prompt} ${trimmed}`,
    output,
    outputType: final.outputType,
    exit: final.exit,
    top: final.top,
    editorPath: final.editorPath,
    reboot: final.reboot,
    cwd: shell.getDisplayCwd(),
    prompt: shell.getPrompt(),
  };
}
