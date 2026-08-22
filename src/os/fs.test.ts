import { describe, it, expect } from 'vitest'
import { ROOT, resolvePath, listDir, getNodeAtPath, pathJoin, isFolder, findChild } from './fs'

describe('fs: pathJoin', () => {
  it('joins relative paths', () => {
    expect(pathJoin('/a/b', 'c')).toBe('/a/b/c')
    expect(pathJoin('/a/b/', 'c')).toBe('/a/b/c')
    expect(pathJoin('/a/b', 'c/d')).toBe('/a/b/c/d')
  })
  it('absolute second arg ignores first', () => {
    expect(pathJoin('/a/b', '/c/d')).toBe('/c/d')
    expect(pathJoin('/x', '/y')).toBe('/y')
  })
  it('handles . and ..', () => {
    expect(pathJoin('/a/b', '.')).toBe('/a/b')
    expect(pathJoin('/a/b', '../c')).toBe('/a/c')
    expect(pathJoin('/a/b/c', '../../d')).toBe('/a/d')
    expect(pathJoin('/a/b', './c')).toBe('/a/b/c')
  })
  it('handles trailing and multiple slashes', () => {
    expect(pathJoin('/a//b///', 'c')).toBe('/a/b/c')
    expect(pathJoin('/a/b', 'c/')).toBe('/a/b/c')
  })
  it('handles ~ expansion', () => {
    expect(pathJoin('~', 'Desktop')).toBe('/Users/garvit/Desktop')
    expect(pathJoin('/a', '~/b')).toBe('/Users/garvit/b')
    expect(pathJoin('/a', '~')).toBe('/Users/garvit')
  })
})

describe('fs: helpers isFolder/findChild', () => {
  it('isFolder distinguishes folder vs file', () => {
    const folder = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop')!
    expect(isFolder(folder)).toBe(true)
    const file = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop/hello.txt')!
    expect(isFolder(file)).toBe(false)
  })
  it('findChild finds existing and undefined for missing', () => {
    const desktop = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop')!
    expect(findChild(desktop, 'hello.txt')?.name).toBe('hello.txt')
    expect(findChild(desktop, 'nonexistent')).toBeUndefined()
    const file = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop/hello.txt')!
    expect(findChild(file, 'anything')).toBeUndefined()
  })
})

describe('fs: getNodeAtPath', () => {
  it('resolves root "/"', () => {
    const node = getNodeAtPath(ROOT, '/')
    expect(node).not.toBeNull()
    expect(node?.id).toBe('/')
  })
  it('resolves "/Macintosh HD"', () => {
    const node = getNodeAtPath(ROOT, '/Macintosh HD')
    expect(node?.name).toBe('Macintosh HD')
    expect(isFolder(node!)).toBe(true)
  })
  it('resolves alias "/Users/garvit" like canon', () => {
    const alias = getNodeAtPath(ROOT, '/Users/garvit')
    const canon = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit')
    expect(alias).not.toBeNull()
    expect(canon).not.toBeNull()
    expect(alias?.id).toBe(canon?.id)
  })
  it('resolves Pictures wallpapers', () => {
    const pic = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Pictures/Big Sur Day.jpg')
    expect(pic?.name).toBe('Big Sur Day.jpg')
    expect(pic?.appHint).toBe('photos')
    const aliasPic = getNodeAtPath(ROOT, '/Users/garvit/Pictures/Big Sur Day.jpg')
    expect(aliasPic?.name).toBe('Big Sur Day.jpg')
  })
  it('handles trailing slash and multiple slashes', () => {
    const a = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop/')
    const b = getNodeAtPath(ROOT, '//Macintosh HD///Users//garvit//Desktop')
    expect(a?.name).toBe('Desktop')
    expect(b?.name).toBe('Desktop')
  })
  it('handles . and .. in absolute path', () => {
    const node = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop/../Documents')
    expect(node?.name).toBe('Documents')
    const node2 = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/./Desktop')
    expect(node2?.name).toBe('Desktop')
  })
  it('handles ~ and ~/ expansion', () => {
    const home = getNodeAtPath(ROOT, '~')
    expect(home?.name).toBe('garvit')
    const desktop = getNodeAtPath(ROOT, '~/Desktop')
    expect(desktop?.name).toBe('Desktop')
    const aliasTilde = getNodeAtPath(ROOT, '~/Pictures/Big Sur Day.jpg')
    expect(aliasTilde?.name).toBe('Big Sur Day.jpg')
  })
  it('returns null for missing path', () => {
    expect(getNodeAtPath(ROOT, '/nonexistent')).toBeNull()
    expect(getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Nope/file.txt')).toBeNull()
  })
})

describe('fs: resolvePath', () => {
  it('resolves relative path from cwd', () => {
    const cwd = '/Macintosh HD/Users/garvit'
    const node = resolvePath(ROOT, cwd, 'Desktop')
    expect(node?.name).toBe('Desktop')
  })
  it('resolves nested relative', () => {
    const cwd = '/Macintosh HD/Users/garvit/Desktop'
    const node = resolvePath(ROOT, cwd, 'hello.txt')
    expect(node?.name).toBe('hello.txt')
  })
  it('absolute target ignores cwd', () => {
    const cwd = '/Macintosh HD/Users/garvit/Desktop'
    const node = resolvePath(ROOT, cwd, '/Macintosh HD/Users/garvit/Documents')
    expect(node?.name).toBe('Documents')
  })
  it('handles "." as cwd itself', () => {
    const cwd = '/Macintosh HD/Users/garvit/Documents'
    const node = resolvePath(ROOT, cwd, '.')
    expect(node?.name).toBe('Documents')
  })
  it('handles "" empty as cwd', () => {
    const cwd = '/Macintosh HD/Users/garvit/Pictures'
    expect(resolvePath(ROOT, cwd, '')?.name).toBe('Pictures')
  })
  it('handles ".." (cd ..)', () => {
    const cwd = '/Macintosh HD/Users/garvit/Desktop'
    const parent = resolvePath(ROOT, cwd, '..')
    expect(parent?.name).toBe('garvit')
    const grand = resolvePath(ROOT, cwd, '../..')
    expect(grand?.name).toBe('Users')
  })
  it('handles "../Documents" sibling navigation', () => {
    const cwd = '/Macintosh HD/Users/garvit/Desktop'
    const sib = resolvePath(ROOT, cwd, '../Documents')
    expect(sib?.name).toBe('Documents')
  })
  it('handles ".." at root stays root', () => {
    const node = resolvePath(ROOT, '/', '..')
    expect(node?.id).toBe('/')
  })
  it('handles "~" -> home alias', () => {
    const node = resolvePath(ROOT, '/tmp', '~')
    expect(node?.name).toBe('garvit')
  })
  it('handles "~/..." from any cwd', () => {
    const node = resolvePath(ROOT, '/Macintosh HD', '~/Documents/notes.txt')
    expect(node?.name).toBe('notes.txt')
  })
  it('alias cwd with relative resolve', () => {
    const cwd = '/Users/garvit'
    const node = resolvePath(ROOT, cwd, 'Desktop/hello.txt')
    expect(node?.name).toBe('hello.txt')
  })
  it('returns null for missing', () => {
    const cwd = '/Macintosh HD/Users/garvit'
    expect(resolvePath(ROOT, cwd, 'Nonexistent')).toBeNull()
    expect(resolvePath(ROOT, cwd, '/nope')).toBeNull()
  })
  it('handles absolute missing returns null', () => {
    expect(resolvePath(ROOT, '/Macintosh HD', '/Macintosh HD/Users/garvit/Desktop/missing.txt')).toBeNull()
  })
  it('handles complex relative with dots', () => {
    const cwd = '/Macintosh HD/Users/garvit/Documents'
    const node = resolvePath(ROOT, cwd, '../Desktop/./hello.txt')
    expect(node?.name).toBe('hello.txt')
  })
})

describe('fs: listDir', () => {
  it('returns children for folder', () => {
    const desktop = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop')!
    const children = listDir(desktop)
    expect(children).not.toBeNull()
    expect(children!.length).toBeGreaterThan(0)
    expect(children!.map((c) => c.name)).toContain('hello.txt')
  })
  it('returns empty array for empty folder', () => {
    const myFolder = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop/My Folder')!
    expect(listDir(myFolder)).toEqual([])
  })
  it('returns null for file', () => {
    const file = getNodeAtPath(ROOT, '/Macintosh HD/Users/garvit/Desktop/hello.txt')!
    expect(listDir(file)).toBeNull()
  })
  it('returns null for alias folder? still works', () => {
    const docs = getNodeAtPath(ROOT, '/Users/garvit/Documents')!
    expect(listDir(docs)!.map((c) => c.name)).toContain('notes.txt')
  })
  it('Applications contains virtual apps', () => {
    const apps = getNodeAtPath(ROOT, '/Users/garvit/Applications')!
    const listing = listDir(apps)!
    expect(listing.length).toBeGreaterThanOrEqual(5)
    expect(listing.map((c) => c.name)).toContain('Finder.app')
    expect(listing.map((c) => c.name)).toContain('Terminal.app')
  })
})
