import type { AppId, FSNode } from '../os/types'

// Local FS helpers — falls back to minimal implementation if src/os/fs.ts not available
// or to stay compatible with both simple FS (root -> Users) and aliased FS (root -> Macintosh HD -> Users)
const HOME_PATH = '/Users/garvit'

function normalizePath(p: string): string {
  if (!p) return '/'
  // expand ~ already handled in resolvePathString, but keep here for pwd
  if (p === '~' || p.startsWith('~/')) {
    p = HOME_PATH + p.slice(1)
  }
  const parts = p.split('/')
  const stack: string[] = []
  for (const seg of parts) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      if (stack.length > 0) stack.pop()
      continue
    }
    stack.push(seg)
  }
  return '/' + stack.join('/')
}

function resolvePathString(cwd: string, target: string): string {
  if (!target || target.trim() === '' || target.trim() === '.') return normalizePath(cwd)
  const t = target.trim()
  if (t === '~' || t.startsWith('~/')) {
    return normalizePath(HOME_PATH + t.slice(1))
  }
  if (t.startsWith('/')) return normalizePath(t)
  if (t.startsWith('~')) return normalizePath(HOME_PATH)
  const base = cwd.endsWith('/') ? cwd.slice(0, -1) : cwd
  return normalizePath(base + '/' + t)
}

function getNodeDirect(root: FSNode, absPath: string): FSNode | null {
  const norm = normalizePath(absPath)
  if (norm === '/') return root
  const parts = norm.split('/').filter(Boolean)
  let cur: FSNode | undefined = root
  for (const part of parts) {
    if (!cur || cur.kind !== 'folder' || !cur.children) return null
    const next: FSNode | undefined = cur.children.find((c: FSNode) => c.name === part)
    if (!next) return null
    cur = next
  }
  return cur ?? null
}

function getNode(root: FSNode, absPath: string): FSNode | null {
  const direct = getNodeDirect(root, absPath)
  if (direct) return direct
  const norm = normalizePath(absPath)
  // Alias: /Users -> /Macintosh HD/Users (for the fuller FS tree)
  if (norm === '/Users' || norm.startsWith('/Users/')) {
    const canon = '/Macintosh HD' + norm
    const aliased = getNodeDirect(root, canon)
    if (aliased) return aliased
  }
  if (norm.startsWith('/Macintosh HD')) {
    const decanon = norm.replace(/^\/Macintosh HD/, '') || '/'
    const dec = getNodeDirect(root, decanon)
    if (dec) return dec
  }
  return null
}

export interface TerminalContext {
  cwd: string
  fs: FSNode
  env?: Record<string, string>
}

export interface TerminalResult {
  output: string
  newCwd?: string
  clear?: boolean
  openApp?: AppId
  exit?: boolean
}

const HELP_TEXT = [
  'Available commands:',
  '  help     - Show this help',
  '  ls       - List directory contents',
  '  cd       - Change directory',
  '  pwd      - Print working directory',
  '  cat      - Display file contents',
  '  echo     - Display text',
  '  clear    - Clear terminal',
  '  whoami   - Display current user',
  '  date     - Display current date',
  '  uname    - Display system information',
  '  open     - Open an application (open -a <AppName>)',
  '  sudo     - Execute as superuser',
  '  neofetch - Display system information',
].join('\n')

const SUDO_MSG = 'garvit is not in the sudoers file.  This incident will be reported.'

const NEOFETCH_BANNER = [
  '                   -/+oossssoo+/-                    garvit@macbook-pro',
  '                `:+ssssssssssssssssss+:`             -----------------',
  '              -+ssssssssssssssssssyyssss+-           OS: macOS Big Sur 11.7',
  '            .ossssssssssssssssssdMMMNysssso.          Host: MacBookPro18,1',
  '           /ssssssssssshdmmNNmmyNMMMMhssssss/          Kernel: Darwin 20.6.0',
  '          +ssssssssshmydMMMMMMMNddddyssssssss+         Uptime: 12 days',
  '         /sssssssshNMMMyhhyyyyhmNMMMNhssssssss/         Packages: 42 (brew)',
  '        .ssssssssdMMMNhsssssssssshNMMMdssssssss.        Shell: zsh 5.8',
  '        +sssshhhyNMMNyssssssssssssyNMMMysssssss+        Resolution: 2560x1600',
  '        ossyNMMMNyMMhsssssssssssssshmmmhssssssso        DE: Aqua',
  '        ossyNMMMNyMMhsssssssssssssshmmmhssssssso        WM: Quartz Compositor',
  '        +sssshhhyNMMNyssssssssssssyNMMMysssssss+        Terminal: Terminal.app',
  '        .ssssssssdMMMNhsssssssssshNMMMdssssssss.        CPU: Apple Silicon M1',
  '         /sssssssshNMMMyhhyyyyhmNMMMNhssssssss/         GPU: Apple M1',
  '          +ssssssssshmydMMMMMMMNddddyssssssss+         Memory: 8192MiB / 16384MiB',
  '           /ssssssssssshdmmNNmmyNMMMMhssssss/          ',
  '            .ossssssssssssssssssdMMMNysssso.           macOS Big Sur 11.7 · Darwin 20.6 · Apple Silicon · 16GB · 512GB SSD',
  '              -+ssssssssssssssssssyyssss+-           ',
  '                `:+ssssssssssssssssss+:`             ',
  '                   -/+oossssoo+/-                    ',
  '                                                    Apple  macOS Big Sur',
].join('\n')

const UNAME_SHORT = 'Darwin'
const UNAME_A =
  'Darwin macbook-pro 20.6.0 Darwin Kernel Version 20.6.0: Wed Jun 23 00:26:31 PDT 2021; root:xnu-7195.141.2~5/RELEASE_X86_64 x86_64'

const APP_ALIASES: Record<string, AppId> = {
  finder: 'finder',
  safari: 'safari',
  photos: 'photos',
  calendar: 'calendar',
  notes: 'notes',
  music: 'music',
  settings: 'settings',
  'system preferences': 'settings',
  systempreferences: 'settings',
  'system settings': 'settings',
  systemsettings: 'settings',
  terminal: 'terminal',
  calculator: 'calculator',
  textedit: 'textedit',
  'text edit': 'textedit',
  about: 'about',
  'about this mac': 'about',
  aboutthismac: 'about',
}

function mapAppName(name: string): AppId | undefined {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/\.app$/i, '')
    .replace(/\s+/g, ' ')
  return APP_ALIASES[normalized]
}

export function tokenize(line: string): string[] {
  const tokens: string[] = []
  let cur = ''
  let quote: string | null = null
  let inToken = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === quote) {
        quote = null
        // keep inToken true to allow empty quoted strings to be recognized
        inToken = true
      } else if (ch === '\\' && quote === '"') {
        // handle escaped char inside double quotes
        if (i + 1 < line.length) {
          i++
          cur += line[i]
        }
      } else {
        cur += ch
      }
    } else {
      if (ch === '"' || ch === "'") {
        quote = ch
        inToken = true
      } else if (ch === '\\') {
        if (i + 1 < line.length) {
          i++
          cur += line[i]
          inToken = true
        }
      } else if (/\s/.test(ch)) {
        if (inToken) {
          tokens.push(cur)
          cur = ''
          inToken = false
        }
      } else {
        cur += ch
        inToken = true
      }
    }
  }
  if (inToken || quote) {
    tokens.push(cur)
  }
  return tokens
}

export function parseLine(line: string): { cmd: string; args: string[]; raw: string } {
  const tokens = tokenize(line)
  if (tokens.length === 0) return { cmd: '', args: [], raw: line }
  const [first, ...rest] = tokens
  return { cmd: first.toLowerCase(), args: rest, raw: line }
}

export function runCommand(line: string, ctx: TerminalContext): TerminalResult {
  const { cmd, args } = parseLine(line)

  if (!cmd) return { output: '' }

  switch (cmd) {
    case 'help': {
      return { output: HELP_TEXT }
    }
    case 'ls': {
      const targetArg = args[0]
      const targetPath = targetArg ? resolvePathString(ctx.cwd, targetArg) : normalizePath(ctx.cwd)
      const node = getNode(ctx.fs, targetPath)
      if (!node) {
        const name = targetArg ?? ctx.cwd
        return { output: `ls: ${name}: No such file or directory` }
      }
      if (node.kind !== 'folder') {
        const name = targetArg ?? ctx.cwd
        return { output: `ls: ${name}: Not a directory` }
      }
      const children = node.children ?? []
      const names = children.map((c) => c.name)
      return { output: names.join('\n') }
    }
    case 'cd': {
      if (args.length === 0) {
        return { output: '', newCwd: normalizePath(HOME_PATH) }
      }
      const targetArg = args[0]
      const targetPath = resolvePathString(ctx.cwd, targetArg)
      const node = getNode(ctx.fs, targetPath)
      if (!node) {
        return { output: `cd: no such file or directory: ${targetArg}` }
      }
      if (node.kind !== 'folder') {
        return { output: `cd: not a directory: ${targetArg}` }
      }
      return { output: '', newCwd: normalizePath(targetPath) }
    }
    case 'pwd': {
      return { output: normalizePath(ctx.cwd) }
    }
    case 'cat': {
      if (args.length === 0) {
        return { output: 'cat: missing operand' }
      }
      const targetArg = args[0]
      const targetPath = resolvePathString(ctx.cwd, targetArg)
      const node = getNode(ctx.fs, targetPath)
      if (!node) {
        return { output: `cat: ${targetArg}: No such file or directory` }
      }
      if (node.kind === 'folder') {
        return { output: `cat: ${targetArg}: Is a directory` }
      }
      return { output: node.content ?? '' }
    }
    case 'echo': {
      return { output: args.join(' ') }
    }
    case 'clear': {
      return { output: '', clear: true }
    }
    case 'whoami': {
      return { output: 'garvit' }
    }
    case 'date': {
      return { output: new Date().toString() }
    }
    case 'uname': {
      if (args[0] === '-a' || args[0] === '--all') {
        return { output: UNAME_A }
      }
      return { output: UNAME_SHORT }
    }
    case 'open': {
      if (args[0] !== '-a' || args.length < 2) {
        return { output: 'usage: open -a <AppName>' }
      }
      const appName = args.slice(1).join(' ')
      const appId = mapAppName(appName)
      if (!appId) {
        return { output: `open: unknown application: ${appName}` }
      }
      return { output: `Opening ${appName}...`, openApp: appId }
    }
    case 'sudo': {
      return { output: SUDO_MSG }
    }
    case 'neofetch': {
      return { output: NEOFETCH_BANNER }
    }
    case 'exit': {
      return { output: '', exit: true }
    }
    default: {
      return { output: `${cmd}: command not found` }
    }
  }
}
