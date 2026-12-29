import { describe, it, expect, vi, afterEach } from 'vitest'
import { isVditorEditorReady, waitForVditorEditorReady } from '../vditor-ready.js'

describe('isVditorEditorReady', () => {
  it('after 未触发时即使内部实例存在也视为未就绪', () => {
    const vditor = { vditor: { lute: {} } }
    expect(isVditorEditorReady(vditor, false)).toBe(false)
  })

  it('lute 尚未加载时视为未就绪', () => {
    const vditor = { vditor: { lute: undefined } }
    expect(isVditorEditorReady(vditor, true)).toBe(false)
  })

  it('after 已触发且 lute 可用时视为就绪', () => {
    const vditor = { vditor: { lute: {} } }
    expect(isVditorEditorReady(vditor, true)).toBe(true)
  })

  it('实例为空或尚未创建时视为未就绪', () => {
    expect(isVditorEditorReady(null, true)).toBe(false)
    expect(isVditorEditorReady('', true)).toBe(false)
    expect(isVditorEditorReady({ vditor: null }, true)).toBe(false)
  })
})

describe('waitForVditorEditorReady', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('就绪后立即返回 true', async () => {
    const ready = await waitForVditorEditorReady(() => ({
      vditor: { vditor: { lute: {} } },
      editorReady: true,
    }), { timeoutMs: 200, intervalMs: 20 })

    expect(ready).toBe(true)
  })

  it('等待期间变为就绪时返回 true', async () => {
    vi.useFakeTimers()
    let editorReady = false
    const pending = waitForVditorEditorReady(() => ({
      vditor: { vditor: { lute: editorReady ? {} : undefined } },
      editorReady,
    }), { timeoutMs: 500, intervalMs: 50 })

    await vi.advanceTimersByTimeAsync(80)
    editorReady = true
    await vi.advanceTimersByTimeAsync(50)

    await expect(pending).resolves.toBe(true)
  })

  it('超时仍未就绪时返回 false', async () => {
    vi.useFakeTimers()
    const pending = waitForVditorEditorReady(() => ({
      vditor: { vditor: { lute: undefined } },
      editorReady: false,
    }), { timeoutMs: 120, intervalMs: 40 })

    await vi.advanceTimersByTimeAsync(200)
    await expect(pending).resolves.toBe(false)
  })
})
