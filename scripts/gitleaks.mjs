import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function findGitleaks() {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      const linksExe = path.join(localAppData, 'Microsoft', 'WinGet', 'Links', 'gitleaks.exe');
      if (fs.existsSync(linksExe)) return linksExe;
      const pkgDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
      if (fs.existsSync(pkgDir)) {
        for (const entry of fs.readdirSync(pkgDir)) {
          if (entry.startsWith('Gitleaks.Gitleaks')) {
            const candidate = path.join(pkgDir, entry, 'gitleaks.exe');
            if (fs.existsSync(candidate)) return candidate;
          }
        }
      }
    }
  }
  return 'gitleaks';
}

const bin = findGitleaks();
execFileSync(bin, ['detect', '--source', '.', '--no-banner'], { stdio: 'inherit' });
execFileSync(bin, ['dir', '.', '--no-banner'], { stdio: 'inherit' });
