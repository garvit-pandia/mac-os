import type { FSNode, AppId } from './types'

const HOME_ALIAS = '/Users/garvit'
const HOME_CANON = '/Macintosh HD/Users/garvit'

export const HOME_PATH = HOME_ALIAS

function expandTilde(p: string): string {
  if (p === '~' || p.startsWith('~/')) return HOME_ALIAS + p.slice(1)
  return p
}

function canonicalizeAlias(p: string): string {
  if (p === '/Users' || p.startsWith('/Users/')) return '/Macintosh HD' + p
  return p
}

function normalizePure(p: string): string {
  if (!p) return '/'
  const parts = p.split('/')
  const stack: string[] = []
  for (const seg of parts) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      if (stack.length > 0) stack.pop()
      continue
    }
    stack.push(seg)
  }
  return '/' + stack.join('/')
}

export function normalizePath(p: string): string {
  if (p == null) return '/'
  const raw = p.trim()
  if (raw === '' || raw === '.') return '/'
  return normalizePure(expandTilde(raw))
}

export function isFolder(node: FSNode): boolean {
  return node.kind === 'folder'
}

export function findChild(node: FSNode, name: string): FSNode | undefined {
  if (!node.children) return undefined
  return node.children.find((c) => c.name === name)
}

export function listDir(node: FSNode): FSNode[] | null {
  if (!isFolder(node)) return null
  if (!node.children) return []
  return node.children
}

export function pathJoin(a: string, b: string): string {
  if (!a) return normalizePure(expandTilde(b) || '/')
  if (!b) return normalizePure(expandTilde(a) || '/')
  const expandedB = expandTilde(b)
  if (expandedB.startsWith('/')) {
    return normalizePure(expandedB)
  }
  const expandedA = expandTilde(a)
  const aTrim = expandedA.replace(/\/+$/, '')
  const bTrim = expandedB.replace(/^\/+/, '')
  const joined = aTrim + '/' + bTrim
  return normalizePure(joined)
}

// Try candidates to support both FS shapes:
// - tree with Macintosh HD (our ROOT)
// - flat tree without it (terminal.test's mock)
function getNodeCandidates(raw: string): string[] {
  const expanded = expandTilde(raw.trim())
  const pure = normalizePure(expanded)
  const canon = normalizePure(canonicalizeAlias(expanded))
  const candidates: string[] = []
  candidates.push(canon)
  if (pure !== canon) candidates.push(pure)
  // add stripped fallback for canon paths -> alias
  const extra: string[] = []
  for (const cand of candidates) {
    if (cand.startsWith('/Macintosh HD/')) {
      const stripped = cand.replace(/^\/Macintosh HD/, '') || '/'
      const norm = normalizePure(stripped)
      if (!candidates.includes(norm) && !extra.includes(norm)) extra.push(norm)
    } else if (cand === '/Macintosh HD') {
      if (!candidates.includes('/') && !extra.includes('/')) extra.push('/')
    }
  }
  candidates.push(...extra)
  return candidates
}

export function getNodeAtPath(root: FSNode, absPath: string): FSNode | null {
  if (absPath == null) return null
  const raw = absPath.trim()
  if (raw === '' || raw === '.') return root
  const candidates = getNodeCandidates(raw)
  for (const cand of candidates) {
    if (cand === '/') return root
    const segs = cand.split('/').filter(Boolean)
    let cur: FSNode = root
    let ok = true
    for (const seg of segs) {
      const child = findChild(cur, seg)
      if (!child) {
        ok = false
        break
      }
      cur = child
    }
    if (ok) return cur
  }
  return null
}

// Alias for terminal logic: getNode(fs, path)
export function getNode(root: FSNode, absPath: string): FSNode | null {
  return getNodeAtPath(root, absPath)
}

// Overloaded resolvePath:
//  - resolvePath(root, cwd, target) -> FSNode|null (spec for Finder/FS tests)
//  - resolvePath(cwd, target) -> string (for Terminal)
export function resolvePath(root: FSNode, cwd: string, target: string): FSNode | null
export function resolvePath(cwd: string, target: string): string
export function resolvePath(a: FSNode | string, b: string, c?: string): FSNode | string | null {
  // 2-arg string version
  if (typeof a === 'string' && typeof b === 'string' && c === undefined) {
    const cwd = a
    const target = b
    const t = target.trim()
    if (t === '' || t === '.') return normalizePath(cwd)
    const isAbs = t.startsWith('/') || t.startsWith('~')
    if (isAbs) return normalizePath(t)
    return pathJoin(cwd, t)
  }
  // 3-arg version
  const root = a as FSNode
  const cwd = b as string
  const target = c as string
  if (target == null) return null
  const t = target.trim()
  if (t === '' || t === '.') {
    return getNodeAtPath(root, cwd)
  }
  const isAbs = t.startsWith('/') || t.startsWith('~')
  if (isAbs) {
    return getNodeAtPath(root, t)
  }
  const joined = pathJoin(cwd, t)
  return getNodeAtPath(root, joined)
}

// ---------------------------------------------------------------------------
// Virtual filesystem tree
// ---------------------------------------------------------------------------

function f(name: string, id: string, content: string, appHint: AppId): FSNode {
  return { id, name, kind: 'file', content, appHint }
}
function img(name: string, id: string): FSNode {
  return { id, name, kind: 'file', appHint: 'photos' }
}

export const ROOT: FSNode = {
  id: '/',
  name: '/',
  kind: 'folder',
  children: [
    {
      id: '/Macintosh HD',
      name: 'Macintosh HD',
      kind: 'folder',
      children: [
        {
          id: '/Macintosh HD/Users',
          name: 'Users',
          kind: 'folder',
          children: [
            {
              id: HOME_CANON,
              name: 'garvit',
              kind: 'folder',
              children: [
                {
                  id: `${HOME_CANON}/Desktop`,
                  name: 'Desktop',
                  kind: 'folder',
                  children: [
                    f('hello.txt', `${HOME_CANON}/Desktop/hello.txt`, 'Hello from macOS!\n', 'textedit'),
                    { id: `${HOME_CANON}/Desktop/My Folder`, name: 'My Folder', kind: 'folder', children: [] },
                    img('screenshot.png', `${HOME_CANON}/Desktop/screenshot.png`),
                  ],
                },
                {
                  id: `${HOME_CANON}/Documents`,
                  name: 'Documents',
                  kind: 'folder',
                  children: [
                    f('notes.txt', `${HOME_CANON}/Documents/notes.txt`, 'Sample doc', 'textedit'),
                    f('todo.txt', `${HOME_CANON}/Documents/todo.txt`, '- Buy milk\n- WWDC\n', 'textedit'),
                    {
                      id: `${HOME_CANON}/Documents/Projects`,
                      name: 'Projects',
                      kind: 'folder',
                      children: [
                        f('readme.md', `${HOME_CANON}/Documents/Projects/readme.md`, '# Projects\n', 'textedit'),
                      ],
                    },
                  ],
                },
                {
                  id: `${HOME_CANON}/Downloads`,
                  name: 'Downloads',
                  kind: 'folder',
                  children: [
                    { id: `${HOME_CANON}/Downloads/archive.zip`, name: 'archive.zip', kind: 'file', appHint: 'finder' },
                  ],
                },
                {
                  id: `${HOME_CANON}/Pictures`,
                  name: 'Pictures',
                  kind: 'folder',
                  children: [
                    img('Big Sur Day.jpg', `${HOME_CANON}/Pictures/Big Sur Day.jpg`),
                    img('Big Sur Night.jpg', `${HOME_CANON}/Pictures/Big Sur Night.jpg`),
                    img('Big Sur Color Day.jpg', `${HOME_CANON}/Pictures/Big Sur Color Day.jpg`),
                    img('Big Sur Color Night.jpg', `${HOME_CANON}/Pictures/Big Sur Color Night.jpg`),
                  ],
                },
                {
                  id: `${HOME_CANON}/Music`,
                  name: 'Music',
                  kind: 'folder',
                  children: [
                    { id: `${HOME_CANON}/Music/Demo.mp3`, name: 'Demo.mp3', kind: 'file', appHint: 'music' },
                    { id: `${HOME_CANON}/Music/Album`, name: 'Album', kind: 'folder', children: [] },
                  ],
                },
                {
                  id: `${HOME_CANON}/Applications`,
                  name: 'Applications',
                  kind: 'folder',
                  children: [
                    { id: `${HOME_CANON}/Applications/Finder.app`, name: 'Finder.app', kind: 'folder', children: [], appHint: 'finder' },
                    { id: `${HOME_CANON}/Applications/Safari.app`, name: 'Safari.app', kind: 'folder', children: [], appHint: 'safari' },
                    { id: `${HOME_CANON}/Applications/Photos.app`, name: 'Photos.app', kind: 'folder', children: [], appHint: 'photos' },
                    { id: `${HOME_CANON}/Applications/Calendar.app`, name: 'Calendar.app', kind: 'folder', children: [], appHint: 'calendar' },
                    { id: `${HOME_CANON}/Applications/Notes.app`, name: 'Notes.app', kind: 'folder', children: [], appHint: 'notes' },
                    { id: `${HOME_CANON}/Applications/Music.app`, name: 'Music.app', kind: 'folder', children: [], appHint: 'music' },
                    { id: `${HOME_CANON}/Applications/Settings.app`, name: 'Settings.app', kind: 'folder', children: [], appHint: 'settings' },
                    { id: `${HOME_CANON}/Applications/Terminal.app`, name: 'Terminal.app', kind: 'folder', children: [], appHint: 'terminal' },
                    { id: `${HOME_CANON}/Applications/Calculator.app`, name: 'Calculator.app', kind: 'folder', children: [], appHint: 'calculator' },
                    { id: `${HOME_CANON}/Applications/TextEdit.app`, name: 'TextEdit.app', kind: 'folder', children: [], appHint: 'textedit' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}

// Provide defaultFS alias for consumers expecting that name (Task 10 stub compat)
export const defaultFS = ROOT

export function createDefaultFS(): FSNode {
  return ROOT
}

export function resolvePathString(cwd: string, target: string): string {
  // string-only overload wrapper for terminal that prefers string resolution
  return resolvePath(cwd, target) as string
}
