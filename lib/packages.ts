import { dirname, getNode, makeDirectory, removePath, writeFile } from "./filesystem";
import { shell } from "./shell";

interface RpkPackage {
  name: string;
  description: string;
  files: Record<string, string[]>;
}

const packages: Record<string, RpkPackage> = {
  scanner: {
    name: "scanner",
    description: "network scan helpers and host inventory scripts",
    files: { "/root/tools/scanner": ["#!/bin/sh", "nmap 10.0.0.0/24"] },
  },
  decryptor: {
    name: "decryptor",
    description: "offline decrypt helper for recovered implant material",
    files: { "/root/tools/decryptor": ["#!/bin/sh", "strings /root/payload.elf | grep C2_KEY"] },
  },
  logwatch: {
    name: "logwatch",
    description: "tail and classify auth/syslog anomalies",
    files: { "/usr/bin/logwatch": ["#!/bin/sh", "journalctl | grep -i beacon"] },
  },
  "net-tools": {
    name: "net-tools",
    description: "legacy ifconfig, netstat, route, arp toolkit",
    files: { "/usr/bin/arp": ["ELF64 net-tools arp"], "/usr/bin/route": ["ELF64 net-tools route"] },
  },
  "exploit-kit": {
    name: "exploit-kit",
    description: "quarantined exploit proof-of-concepts",
    files: { "/root/tools/exploit-kit/README": ["quarantined exploit material", "use for evidence only"] },
  },
};

let installed = new Set<string>(["net-tools"]);

export const getInstalledPackages = (): string[] => [...installed].sort();

export const setInstalledPackages = (names: string[]): void => {
  installed = new Set(names.filter((name) => packages[name]));
};

export const resetInstalledPackages = (): void => {
  installed = new Set(["net-tools"]);
};

export const rpkCommand = (args: string[]): string[] => {
  const [subcommand, name] = args;
  if (!subcommand) return ["usage: rpk <update|list|install|remove|info> [pkg]"];
  if (subcommand === "update") {
    return [
      "Hit:1 r00tsh://mirror/core stable InRelease",
      "Reading package lists... Done",
      "5 packages indexed, 0 security advisories hidden",
    ];
  }
  if (subcommand === "list") {
    return Object.values(packages).map((pkg) => {
      const mark = installed.has(pkg.name) ? "installed" : "available";
      return `${pkg.name.padEnd(12)} ${mark.padEnd(10)} ${pkg.description}`;
    });
  }
  if (subcommand === "info") {
    const pkg = packages[name ?? ""];
    if (!pkg) return [`rpk: package '${name ?? ""}' not found`];
    return [
      `Package: ${pkg.name}`,
      `Status: ${installed.has(pkg.name) ? "installed" : "not installed"}`,
      `Description: ${pkg.description}`,
      "Files:",
      ...Object.keys(pkg.files).map((path) => `  ${path}`),
    ];
  }
  if (subcommand === "install") {
    const pkg = packages[name ?? ""];
    if (!pkg) return [`rpk: package '${name ?? ""}' not found`];
    if (installed.has(pkg.name)) return [`${pkg.name} is already installed.`];
    Object.entries(pkg.files).forEach(([path, content]) => {
      const parent = dirname(path);
      if (!getNode(parent, shell.getFileSystem())) {
        makeDirectory(parent, shell.getFileSystem(), { owner: "root", group: "root" });
      }
      writeFile(path, content, shell.getFileSystem(), { mode: "-rwxr-xr-x", owner: "root", group: "root" });
    });
    installed.add(pkg.name);
    return [
      `Selecting previously unselected package ${pkg.name}.`,
      `Unpacking ${pkg.name}...`,
      `Setting up ${pkg.name}...`,
    ];
  }
  if (subcommand === "remove") {
    const pkg = packages[name ?? ""];
    if (!pkg) return [`rpk: package '${name ?? ""}' not found`];
    if (!installed.delete(name ?? "")) return [`Package '${name ?? ""}' is not installed.`];
    Object.keys(pkg.files).forEach((path) => removePath(path, false, shell.getFileSystem()));
    return [`Removing ${name}...`, "Package database updated."];
  }
  return ["usage: rpk <update|list|install|remove|info> [pkg]"];
};
