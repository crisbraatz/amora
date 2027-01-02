import type { OsPlatform } from './preferences';

export interface OsInstallSpec {
  readonly id: OsPlatform;
  readonly label: string;
  readonly shellLabel: string;
  readonly command: string;
  readonly verifyCommand: string;
}

export const POSIX_INSTALL_COMMAND =
  'curl -fsSL https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.sh | sh';

export const WINDOWS_INSTALL_COMMAND =
  'irm https://raw.githubusercontent.com/crisbraatz/amora/main/installers/install.ps1 | iex';

export const OS_INSTALL_SPECS: Readonly<Record<OsPlatform, OsInstallSpec>> = {
  macos: {
    id: 'macos',
    label: 'macOS',
    shellLabel: 'zsh / sh',
    command: POSIX_INSTALL_COMMAND,
    verifyCommand: 'amora',
  },
  linux: {
    id: 'linux',
    label: 'Linux',
    shellLabel: 'sh / bash',
    command: POSIX_INSTALL_COMMAND,
    verifyCommand: 'amora',
  },
  windows: {
    id: 'windows',
    label: 'Windows',
    shellLabel: 'PowerShell',
    command: WINDOWS_INSTALL_COMMAND,
    verifyCommand: 'amora',
  },
};

export interface OsDetectionInput {
  readonly userAgentDataPlatform?: string | null;
  readonly platform?: string | null;
  readonly userAgent?: string | null;
}

export function detectOsPlatform(input: OsDetectionInput): OsPlatform {
  const combined = [input.userAgentDataPlatform, input.platform, input.userAgent]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .join(' ')
    .toLowerCase();

  if (combined.includes('win')) {
    return 'windows';
  }
  if (combined.includes('mac') || combined.includes('darwin') || combined.includes('iphone') || combined.includes('ipad')) {
    return 'macos';
  }
  if (combined.includes('linux') || combined.includes('x11') || combined.includes('android') || combined.includes('ubuntu') || combined.includes('fedora')) {
    return 'linux';
  }

  return 'macos';
}

export function resolveOsPlatform(
  storedOs: OsPlatform | null,
  detectionInput: OsDetectionInput,
): OsPlatform {
  if (storedOs) {
    return storedOs;
  }
  return detectOsPlatform(detectionInput);
}
