import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isAbsoluteBatakPath, resolveBatakPathRoot, sanitizeBatakPathRoot } from './pathUtils';

describe('resolveBatakPathRoot', () => {
  it('rejects empty and relative values', () => {
    expect(resolveBatakPathRoot(undefined)).toBeUndefined();
    expect(resolveBatakPathRoot('   ')).toBeUndefined();
    expect(resolveBatakPathRoot('relative/root')).toBeUndefined();
  });

  it('retains absolute paths without requiring them to exist', () => {
    const absolute = path.resolve('nonexistent-batak-root');
    expect(resolveBatakPathRoot(`  ${absolute}  `)).toBe(absolute);
  });

  it('expands a home-relative root before validation', () => {
    expect(resolveBatakPathRoot('~')).toBe(os.homedir());
  });

  it('removes a rejected value from the child-process environment', () => {
    const env = { BATAK_PATH_ROOT: 'relative/root' };
    expect(sanitizeBatakPathRoot(env)).toBeUndefined();
    expect(env).not.toHaveProperty('BATAK_PATH_ROOT');
  });

  it('matches Rust absolute-path handling on Windows', () => {
    expect(isAbsoluteBatakPath('C:\\batak\\root', 'win32')).toBe(true);
    expect(isAbsoluteBatakPath('\\\\server\\share\\batak', 'win32')).toBe(true);
    expect(isAbsoluteBatakPath('C:batak\\root', 'win32')).toBe(false);
    expect(isAbsoluteBatakPath('\\batak\\root', 'win32')).toBe(false);
    expect(isAbsoluteBatakPath('/batak/root', 'win32')).toBe(false);
  });
});
