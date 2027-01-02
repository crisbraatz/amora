import { describe, expect, it } from 'vitest';
import {
  OS_INSTALL_SPECS,
  POSIX_INSTALL_COMMAND,
  WINDOWS_INSTALL_COMMAND,
  detectOsPlatform,
  resolveOsPlatform,
} from '../../src/lib/os-install';

describe('os-install', () => {
  it('detects Windows, macOS, and Linux from navigator hints', () => {
    expect(detectOsPlatform({ userAgentDataPlatform: 'Windows' })).toBe('windows');
    expect(detectOsPlatform({ platform: 'Win32' })).toBe('windows');
    expect(detectOsPlatform({ platform: 'MacIntel' })).toBe('macos');
    expect(detectOsPlatform({ userAgent: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64)' })).toBe('linux');
  });

  it('respects stored OS preference over browser detection', () => {
    expect(resolveOsPlatform('windows', { platform: 'MacIntel' })).toBe('windows');
    expect(resolveOsPlatform(null, { platform: 'Linux x86_64' })).toBe('linux');
  });

  it('exposes the exact official install commands', () => {
    expect(OS_INSTALL_SPECS.macos.command).toBe(POSIX_INSTALL_COMMAND);
    expect(OS_INSTALL_SPECS.linux.command).toBe(POSIX_INSTALL_COMMAND);
    expect(OS_INSTALL_SPECS.windows.command).toBe(WINDOWS_INSTALL_COMMAND);
  });
});
