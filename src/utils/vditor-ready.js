/**
 * Vditor 就绪判断
 *
 * Vditor 构造函数返回后仍会异步加载 i18n 与 lute。
 * 只有 after 回调触发且 lute 可用时，setValue 才安全。
 */

/**
 * 判断 Vditor 是否已完成异步初始化，可以安全调用 setValue
 * @param {object|string|null|undefined} vditorInstance - MyVditor 持有的 Vditor 实例
 * @param {boolean} editorReady - after 回调是否已触发
 * @returns {boolean}
 */
export function isVditorEditorReady(vditorInstance, editorReady) {
  return Boolean(
    editorReady &&
    vditorInstance &&
    vditorInstance.vditor &&
    vditorInstance.vditor.lute
  )
}

/**
 * 轮询等待编辑器就绪
 * @param {() => { vditor: object|string|null|undefined, editorReady: boolean }} getState
 * @param {{ timeoutMs?: number, intervalMs?: number }} [options]
 * @returns {Promise<boolean>}
 */
export async function waitForVditorEditorReady(getState, options = {}) {
  const timeoutMs = options.timeoutMs ?? 10000
  const intervalMs = options.intervalMs ?? 50
  const startedAt = Date.now()

  while (Date.now() - startedAt < timeoutMs) {
    const state = getState()
    if (isVditorEditorReady(state?.vditor, state?.editorReady)) {
      return true
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }

  const state = getState()
  return isVditorEditorReady(state?.vditor, state?.editorReady)
}
