import { describe, it, expect } from 'vitest'
import { tokenize, parseLine, runCommand } from './terminal'
import type { FSNode } from '../os/types'

// Helper to build a predictable FS tree for tests
function makeTestFS(): FSNode {
  return {
    id: 'root',
    name: '',
    kind: 'folder',
    children: [
      {
        id: 'users',
        name: 'Users',
        kind: 'folder',
        children: [
          {
            id: 'garvit',
            name: 'garvit',
            kind: 'folder',
            children: [
              {
                id: 'desktop',
                name: 'Desktop',
                kind: 'folder',
                children: [
                  { id: 'f1', name: 'hello.txt', kind: 'file', content: 'Hello, world!' },
                  { id: 'f2', name: 'data.json', kind: 'file', content: '{"key":"value"}' },
                ],
              },
              {
                id: 'documents',
                name: 'Documents',
                kind: 'folder',
                children: [{ id: 'f3', name: 'readme.txt', kind: 'file', content: 'This is readme' }],
              },
              { id: 'downloads', name: 'Downloads', kind: 'folder', children: [] },
            ],
          },
        ],
      },
      {
        id: 'applications',
        name: 'Applications',
        kind: 'folder',
        children: [],
      },
    ],
  }
}

const fs = makeTestFS()
const baseCtx = { cwd: '/Users/garvit', fs }

describe('tokenize', () => {
  it('splits simple words', () => {
    expect(tokenize('ls -a')).toEqual(['ls', '-a'])
    expect(tokenize('cat file.txt')).toEqual(['cat', 'file.txt'])
  })

  it('trims and collapses whitespace', () => {
    expect(tokenize('  echo   hello   world  ')).toEqual(['echo', 'hello', 'world'])
  })

  it('respects double quotes', () => {
    expect(tokenize('echo "hello world"')).toEqual(['echo', 'hello world'])
    expect(tokenize('echo "a b" c')).toEqual(['echo', 'a b', 'c'])
  })

  it('respects single quotes', () => {
    expect(tokenize("echo 'hello world'")).toEqual(['echo', 'hello world'])
  })

  it('handles mixed quotes', () => {
    expect(tokenize(`echo "a 'b' c"`)).toEqual(['echo', "a 'b' c"])
    expect(tokenize(`echo 'a "b" c'`)).toEqual(['echo', 'a "b" c'])
  })

  it('handles empty quoted string', () => {
    expect(tokenize('echo ""')).toEqual(['echo', ''])
    expect(tokenize("echo ''")).toEqual(['echo', ''])
  })

  it('handles empty input', () => {
    expect(tokenize('')).toEqual([])
    expect(tokenize('   ')).toEqual([])
  })

  it('handles escaped spaces', () => {
    expect(tokenize('echo hello\\ world')).toEqual(['echo', 'hello world'])
  })
})

describe('parseLine', () => {
  it('parses cmd and args', () => {
    expect(parseLine('ls -a')).toEqual({ cmd: 'ls', args: ['-a'], raw: 'ls -a' })
  })

  it('lowercases cmd', () => {
    expect(parseLine('LS')).toEqual({ cmd: 'ls', args: [], raw: 'LS' })
  })

  it('preserves raw', () => {
    const raw = '  echo "hello world"  '
    const res = parseLine(raw)
    expect(res.raw).toBe(raw)
    expect(res.cmd).toBe('echo')
    expect(res.args).toEqual(['hello world'])
  })

  it('returns empty cmd for blank line', () => {
    expect(parseLine('')).toEqual({ cmd: '', args: [], raw: '' })
    expect(parseLine('   ')).toEqual({ cmd: '', args: [], raw: '   ' })
  })

  it('splits respecting quotes via tokenize', () => {
    const p = parseLine('open -a "About This Mac"')
    expect(p.cmd).toBe('open')
    expect(p.args).toEqual(['-a', 'About This Mac'])
  })
})

describe('runCommand', () => {
  it('help lists commands', () => {
    const res = runCommand('help', baseCtx)
    expect(res.output).toContain('help')
    expect(res.output).toContain('ls')
    expect(res.output).toContain('cd')
    expect(res.output).toContain('pwd')
    expect(res.output).toContain('cat')
    expect(res.output).toContain('echo')
    expect(res.output).toContain('clear')
    expect(res.output).toContain('whoami')
    expect(res.output).toContain('date')
    expect(res.output).toContain('uname')
    expect(res.output).toContain('open')
    expect(res.output).toContain('sudo')
    expect(res.output).toContain('neofetch')
  })

  it('ls without args lists cwd', () => {
    const res = runCommand('ls', baseCtx)
    // cwd /Users/garvit contains Desktop, Documents, Downloads
    expect(res.output.split('\n').sort()).toEqual(['Desktop', 'Documents', 'Downloads'].sort())
  })

  it('ls with absolute path', () => {
    const res = runCommand('ls /Users/garvit/Desktop', baseCtx)
    expect(res.output.split('\n').sort()).toEqual(['hello.txt', 'data.json'].sort())
  })

  it('ls with relative path', () => {
    const res = runCommand('ls Desktop', baseCtx)
    expect(res.output.split('\n').sort()).toEqual(['hello.txt', 'data.json'].sort())
  })

  it('ls handles . and ..', () => {
    const resDot = runCommand('ls .', baseCtx)
    expect(resDot.output).toContain('Desktop')
    const resDotDot = runCommand('ls ..', { cwd: '/Users/garvit/Desktop', fs })
    // .. from Desktop is /Users/garvit
    expect(resDotDot.output).toContain('Desktop')
  })

  it('ls non-dir error', () => {
    const res = runCommand('ls /Users/garvit/Desktop/hello.txt', baseCtx)
    expect(res.output).toMatch(/Not a directory/i)
  })

  it('ls missing path error', () => {
    const res = runCommand('ls /nope', baseCtx)
    expect(res.output).toMatch(/No such file or directory/)
  })

  it('cd without args goes to home', () => {
    const res = runCommand('cd', { cwd: '/Users/garvit/Desktop', fs })
    expect(res.newCwd).toBe('/Users/garvit')
    expect(res.output).toBe('')
  })

  it('cd with relative path', () => {
    const res = runCommand('cd Desktop', baseCtx)
    expect(res.newCwd).toBe('/Users/garvit/Desktop')
  })

  it('cd .. navigates up', () => {
    const res = runCommand('cd ..', { cwd: '/Users/garvit/Desktop', fs })
    expect(res.newCwd).toBe('/Users/garvit')
    const res2 = runCommand('cd ..', baseCtx)
    expect(res2.newCwd).toBe('/Users')
  })

  it('cd . stays', () => {
    const res = runCommand('cd .', baseCtx)
    expect(res.newCwd).toBe('/Users/garvit')
  })

  it('cd handles absolute path with ..', () => {
    const res = runCommand('cd /Users/garvit/Desktop/../Documents', baseCtx)
    expect(res.newCwd).toBe('/Users/garvit/Documents')
  })

  it('cd missing error keeps cwd unchanged', () => {
    const res = runCommand('cd /nonexistent', baseCtx)
    expect(res.output).toMatch(/no such file or directory/i)
    expect(res.newCwd).toBeUndefined()
  })

  it('cd into file error', () => {
    const res = runCommand('cd /Users/garvit/Desktop/hello.txt', baseCtx)
    expect(res.output).toMatch(/not a directory/i)
    expect(res.newCwd).toBeUndefined()
  })

  it('pwd prints cwd', () => {
    expect(runCommand('pwd', baseCtx).output).toBe('/Users/garvit')
    expect(runCommand('pwd', { cwd: '/Users/garvit/Desktop', fs }).output).toBe('/Users/garvit/Desktop')
  })

  it('cat file content', () => {
    const res = runCommand('cat /Users/garvit/Desktop/hello.txt', baseCtx)
    expect(res.output).toBe('Hello, world!')
  })

  it('cat relative path', () => {
    const res = runCommand('cat Desktop/hello.txt', baseCtx)
    expect(res.output).toBe('Hello, world!')
  })

  it('cat missing error', () => {
    const res = runCommand('cat /Users/garvit/Desktop/missing.txt', baseCtx)
    expect(res.output).toMatch(/No such file or directory/)
  })

  it('cat directory error', () => {
    const res = runCommand('cat /Users/garvit/Desktop', baseCtx)
    expect(res.output).toMatch(/Is a directory/)
  })

  it('cat without operand', () => {
    const res = runCommand('cat', baseCtx)
    expect(res.output).toMatch(/missing operand/i)
  })

  it('echo joins args', () => {
    expect(runCommand('echo hello world', baseCtx).output).toBe('hello world')
    expect(runCommand('echo "hello world"', baseCtx).output).toBe('hello world')
    expect(runCommand('echo', baseCtx).output).toBe('')
  })

  it('echo with quoted spaces preserves inner spaces', () => {
    // tokenize keeps inner spaces as one token, echo joins with space
    expect(runCommand('echo "a   b" c', baseCtx).output).toBe('a   b c')
  })

  it('clear sets flag', () => {
    const res = runCommand('clear', baseCtx)
    expect(res.clear).toBe(true)
    expect(res.output).toBe('')
  })

  it('whoami returns garvit', () => {
    expect(runCommand('whoami', baseCtx).output).toBe('garvit')
  })

  it('date returns current date string', () => {
    const res = runCommand('date', baseCtx)
    const year = new Date().getFullYear().toString()
    expect(res.output).toContain(year)
  })

  it('uname without args', () => {
    expect(runCommand('uname', baseCtx).output).toBe('Darwin')
  })

  it('uname -a returns detailed', () => {
    const res = runCommand('uname -a', baseCtx)
    expect(res.output).toContain('Darwin')
    expect(res.output).toContain('20.6')
  })

  it('open -a valid app', () => {
    const res = runCommand('open -a Finder', baseCtx)
    expect(res.openApp).toBe('finder')
    expect(res.output).toMatch(/Opening/i)
    const res2 = runCommand('open -a Safari', baseCtx)
    expect(res2.openApp).toBe('safari')
    const res3 = runCommand('open -a Calculator', baseCtx)
    expect(res3.openApp).toBe('calculator')
  })

  it('open -a with quotes and spaces', () => {
    const res = runCommand('open -a "About This Mac"', baseCtx)
    expect(res.openApp).toBe('about')
  })

  it('open -a unknown app error', () => {
    const res = runCommand('open -a UnknownApp', baseCtx)
    expect(res.output).toMatch(/unknown application/i)
    expect(res.openApp).toBeUndefined()
  })

  it('open without -a usage error', () => {
    const res = runCommand('open Finder', baseCtx)
    expect(res.output).toMatch(/usage/i)
  })

  it('sudo joke', () => {
    const res = runCommand('sudo ls', baseCtx)
    expect(res.output).toContain('garvit is not in the sudoers file')
    expect(res.output).toContain('This incident will be reported')
    const res2 = runCommand('sudo rm -rf /', baseCtx)
    expect(res2.output).toContain('garvit is not in the sudoers file')
  })

  it('neofetch contains Apple and specs banner', () => {
    const res = runCommand('neofetch', baseCtx)
    expect(res.output).toContain('Apple')
    expect(res.output).toContain('macOS Big Sur 11.7')
    expect(res.output).toContain('Darwin 20.6')
    expect(res.output).toContain('Apple Silicon')
  })

  it('unknown command', () => {
    const res = runCommand('foobar', baseCtx)
    expect(res.output).toMatch(/command not found/)
  })

  it('empty line gives empty output', () => {
    expect(runCommand('', baseCtx).output).toBe('')
    expect(runCommand('   ', baseCtx).output).toBe('')
  })

  it('exit flag', () => {
    const res = runCommand('exit', baseCtx)
    expect(res.exit).toBe(true)
  })

  it('cd with ~ expands to home', () => {
    const res = runCommand('cd ~', { cwd: '/Users/garvit/Desktop', fs })
    expect(res.newCwd).toBe('/Users/garvit')
  })

  it('handles absolute cd to root', () => {
    const res = runCommand('cd /', baseCtx)
    expect(res.newCwd).toBe('/')
    const lsRoot = runCommand('ls /', baseCtx)
    expect(lsRoot.output).toContain('Users')
  })
})
