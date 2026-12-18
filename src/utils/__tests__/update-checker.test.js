/**
 * update-checker 工具函数单元测试
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('element-plus', () => {
  const ElNotification = vi.fn(() => ({ close: vi.fn() }))
  ElNotification.info = vi.fn()
  ElNotification.error = vi.fn()
  ElNotification.success = vi.fn()
  const ElMessageBox = vi.fn()
  ElMessageBox.confirm = vi.fn()
  return {
    ElMessageBox,
    ElNotification,
    ElButton: { name: 'ElButton' },
  }
})

vi.mock('@tauri-apps/plugin-updater', () => ({
  check: vi.fn().mockResolvedValue(null),
}))

vi.mock('@tauri-apps/plugin-process', () => ({
  relaunch: vi.fn().mockResolvedValue(),
}))

vi.mock('../store.js', () => ({
  getIgnoredUpdateVersion: vi.fn().mockResolvedValue(null),
  saveIgnoredUpdateVersion: vi.fn().mockResolvedValue(),
}))

import { checkForUpdate, resetUpdateCheckerState } from '../update-checker.js'
import { ElMessageBox, ElNotification } from 'element-plus'
import { getIgnoredUpdateVersion, saveIgnoredUpdateVersion } from '../store.js'

/** 读取按钮 VNode 的文本内容（兼容字符串子节点与默认插槽函数） */
function getVNodeLabel(vnode) {
  const children = vnode.children
  if (typeof children === 'string') return children
  if (typeof children === 'function') return children()
  if (children && typeof children === 'object' && typeof children.default === 'function') {
    return children.default()
  }
  return null
}

/** 在 VNode 树中按按钮文案查找按钮节点 */
function findButtonByLabel(vnode, label) {
  if (!vnode || typeof vnode !== 'object') return null
  if (Array.isArray(vnode)) {
    for (const child of vnode) {
      const found = findButtonByLabel(child, label)
      if (found) return found
    }
    return null
  }
  if (vnode.props?.onClick) {
    if (getVNodeLabel(vnode) === label) return vnode
  }
  if (Array.isArray(vnode.children)) {
    return findButtonByLabel(vnode.children, label)
  }
  return null
}

/**
 * 模拟用户在更新选择弹窗中的操作
 * @param {'update' | 'later' | 'ignore'} choice
 */
function mockDialogChoice(choice) {
  const labels = {
    update: '立即更新',
    later: '稍后更新',
    ignore: '忽略本次更新',
  }
  ElMessageBox.mockImplementation((options) => new Promise((resolve, reject) => {
    const actions = {
      confirm: () => resolve('confirm'),
      cancel: () => reject('cancel'),
      close: () => reject('close'),
    }
    const vnode = options.message(actions)
    const button = findButtonByLabel(vnode, labels[choice])
    if (!button) throw new Error(`找不到按钮: ${labels[choice]}`)
    button.props.onClick()
  }))
}

/** 构造一个可手动控制完成时机的更新对象 */
function createDeferredUpdate(version = '2.0.0') {
  let fireEvent = null
  let finishDownload = null
  let failDownload = null
  const download = vi.fn((onEvent) => new Promise((resolve, reject) => {
    fireEvent = onEvent
    finishDownload = () => {
      onEvent?.({ event: 'Started', data: { contentLength: 2 * 1024 * 1024 } })
      onEvent?.({ event: 'Progress', data: { chunkLength: 1024 * 1024 } })
      onEvent?.({ event: 'Finished' })
      resolve()
    }
    failDownload = (err) => reject(err)
  }))
  const install = vi.fn().mockResolvedValue()
  const close = vi.fn().mockResolvedValue()
  return {
    update: { version, download, install, close },
    download,
    install,
    close,
    finishDownload: () => finishDownload(),
    failDownload: (err) => failDownload(err),
    fireEvent: (event) => fireEvent?.(event),
  }
}

describe('update-checker', () => {
  beforeEach(() => {
    resetUpdateCheckerState()
    vi.clearAllMocks()

    ElNotification.mockImplementation(() => ({ close: vi.fn() }))
    ElNotification.info.mockReset()
    ElNotification.error.mockReset()
    ElMessageBox.mockReset()
    ElMessageBox.confirm.mockReset()

    getIgnoredUpdateVersion.mockResolvedValue(null)
    saveIgnoredUpdateVersion.mockResolvedValue()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('checkForUpdate', () => {
    it('应该检查更新并返回无更新结果', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      check.mockResolvedValue(null)

      await checkForUpdate({ manual: true })

      expect(ElNotification.info).toHaveBeenCalled()
      expect(ElMessageBox).not.toHaveBeenCalled()
    })

    it('应该在自动检查时不显示无更新提示', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      check.mockResolvedValue(null)

      await checkForUpdate({ manual: false })

      expect(ElNotification.info).not.toHaveBeenCalled()
    })

    it('应该处理检查失败', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      check.mockRejectedValue(new Error('Network error'))

      await checkForUpdate({ manual: true })

      expect(ElNotification.error).toHaveBeenCalled()
    })

    it('发现新版本时应展示“立即更新 / 稍后更新 / 忽略本次更新”三个选项', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const deferred = createDeferredUpdate()
      check.mockResolvedValue(deferred.update)

      let labels = []
      ElMessageBox.mockImplementation((options) => new Promise((resolve, reject) => {
        const actions = { confirm: () => resolve('confirm'), cancel: () => reject('cancel'), close: () => reject('close') }
        const vnode = options.message(actions)
        labels = ['立即更新', '稍后更新', '忽略本次更新'].map(label => !!findButtonByLabel(vnode, label))
        actions.cancel()
      }))

      await checkForUpdate({ manual: true })

      expect(ElMessageBox).toHaveBeenCalled()
      expect(labels).toEqual([true, true, true])
      // 未点击立即更新，不应触发下载
      expect(deferred.download).not.toHaveBeenCalled()
    })

    it('选择“稍后更新”后本次会话自动检查不再提示', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const deferred = createDeferredUpdate()
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('later')

      await checkForUpdate({ manual: false })
      await checkForUpdate({ manual: false })

      expect(ElMessageBox).toHaveBeenCalledTimes(1)
      expect(deferred.download).not.toHaveBeenCalled()
      expect(saveIgnoredUpdateVersion).not.toHaveBeenCalled()
      expect(deferred.close).toHaveBeenCalled()
    })

    it('选择“忽略本次更新”后持久化版本且自动检查跳过该版本', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('ignore')

      await checkForUpdate({ manual: false })

      expect(saveIgnoredUpdateVersion).toHaveBeenCalledWith('2.0.0')
      expect(deferred.download).not.toHaveBeenCalled()

      // 再次自动检查时读取到已忽略版本，不再弹窗
      resetUpdateCheckerState()
      ElMessageBox.mockClear()
      getIgnoredUpdateVersion.mockResolvedValue('2.0.0')

      await checkForUpdate({ manual: false })

      expect(ElMessageBox).not.toHaveBeenCalled()
    })

    it('手动检查时即使版本已被忽略也应当再次提示', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      getIgnoredUpdateVersion.mockResolvedValue('2.0.0')
      mockDialogChoice('later')

      await checkForUpdate({ manual: true })

      expect(ElMessageBox).toHaveBeenCalled()
    })

    it('选择立即更新后应在后台静默下载，不阻塞 checkForUpdate 返回', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('update')

      // 下载尚未完成时 checkForUpdate 就已经返回（不阻塞编辑）
      await checkForUpdate({ manual: true })

      expect(deferred.download).toHaveBeenCalledTimes(1)
      expect(ElNotification).toHaveBeenCalledWith(expect.objectContaining({
        title: '后台更新中',
        duration: 0,
      }))

      // 下载完成后弹出“更新已就绪”通知
      deferred.finishDownload()
      await vi.waitFor(() => {
        expect(ElNotification).toHaveBeenCalledWith(expect.objectContaining({
          title: '更新已就绪',
          duration: 0,
        }))
      })
      expect(deferred.install).not.toHaveBeenCalled()
    })

    it('后台下载期间手动检查应提示正在后台更新，而不是重复下载', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('update')

      await checkForUpdate({ manual: true })
      ElNotification.info.mockClear()

      await checkForUpdate({ manual: true })

      expect(deferred.download).toHaveBeenCalledTimes(1)
      expect(ElNotification.info).toHaveBeenCalledWith(expect.objectContaining({
        message: expect.stringContaining('2.0.0'),
      }))
    })

    it('后台下载失败时应提示错误并允许下次重新检查', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('update')

      await checkForUpdate({ manual: true })
      deferred.failDownload(new Error('boom'))

      await vi.waitFor(() => {
        expect(ElNotification.error).toHaveBeenCalledWith(expect.objectContaining({
          message: expect.stringContaining('下载更新时发生错误'),
        }))
      })
      expect(deferred.close).toHaveBeenCalled()

      // 失败后状态已清理，可以再次弹窗
      ElMessageBox.mockReset()
      mockDialogChoice('later')
      await checkForUpdate({ manual: true })
      expect(ElMessageBox).toHaveBeenCalled()
    })

    it('下载完成后点击“立即重启安装”应执行 install 并重启', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const { relaunch } = await import('@tauri-apps/plugin-process')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('update')

      await checkForUpdate({ manual: true, hasUnsavedChanges: () => false })
      deferred.finishDownload()

      await vi.waitFor(() => {
        expect(ElNotification).toHaveBeenCalledWith(expect.objectContaining({ title: '更新已就绪' }))
      })

      const readyCall = ElNotification.mock.calls.find(([opts]) => opts.title === '更新已就绪')
      const vnode = readyCall[0].message()
      const restartButton = findButtonByLabel(vnode, '立即重启安装')
      expect(restartButton).toBeTruthy()

      ElMessageBox.mockReset()
      ElMessageBox.confirm.mockResolvedValue('confirm')
      restartButton.props.onClick()

      await vi.waitFor(() => {
        expect(deferred.install).toHaveBeenCalledTimes(1)
        expect(relaunch).toHaveBeenCalledTimes(1)
      })
      // 无未保存修改时使用普通确认文案
      expect(ElMessageBox.confirm).toHaveBeenCalledWith(
        expect.stringContaining('是否立即重启应用以完成安装'),
        expect.any(String),
        expect.objectContaining({ confirmButtonText: '立即重启安装' })
      )
    })

    it('存在未保存文档时重启确认应给出丢失修改的警告', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const { relaunch } = await import('@tauri-apps/plugin-process')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('update')

      await checkForUpdate({ manual: true, hasUnsavedChanges: () => true })
      deferred.finishDownload()

      await vi.waitFor(() => {
        expect(pendingReadyOptions()).toBeTruthy()
      })

      const vnode = pendingReadyOptions().message()
      const restartButton = findButtonByLabel(vnode, '立即重启安装')

      ElMessageBox.mockReset()
      ElMessageBox.confirm.mockResolvedValue('confirm')
      restartButton.props.onClick()

      await vi.waitFor(() => {
        expect(deferred.install).toHaveBeenCalledTimes(1)
        expect(relaunch).toHaveBeenCalledTimes(1)
      })
      expect(ElMessageBox.confirm).toHaveBeenCalledWith(
        expect.stringContaining('未保存的修改'),
        expect.any(String),
        expect.objectContaining({ type: 'warning' })
      )
    })

    it('取消重启确认后应重新显示就绪通知', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('update')

      await checkForUpdate({ manual: true, hasUnsavedChanges: () => false })
      deferred.finishDownload()

      await vi.waitFor(() => {
        expect(pendingReadyOptions()).toBeTruthy()
      })

      const restartButton = findButtonByLabel(pendingReadyOptions().message(), '立即重启安装')
      ElMessageBox.confirm.mockRejectedValue('cancel')
      restartButton.props.onClick()

      await vi.waitFor(() => {
        const readyCalls = ElNotification.mock.calls.filter(([opts]) => opts?.title === '更新已就绪')
        expect(readyCalls.length).toBeGreaterThanOrEqual(2)
      })
      expect(deferred.install).not.toHaveBeenCalled()
    })

    it('安装成功但重启失败后应保留更新并允许再次重启', async () => {
      const { check } = await import('@tauri-apps/plugin-updater')
      const { relaunch } = await import('@tauri-apps/plugin-process')
      const deferred = createDeferredUpdate('2.0.0')
      check.mockResolvedValue(deferred.update)
      mockDialogChoice('update')
      relaunch.mockRejectedValueOnce(new Error('relaunch failed'))

      await checkForUpdate({ manual: true, hasUnsavedChanges: () => false })
      deferred.finishDownload()

      await vi.waitFor(() => {
        expect(pendingReadyOptions()).toBeTruthy()
      })

      ElMessageBox.confirm.mockResolvedValue('confirm')
      findButtonByLabel(pendingReadyOptions().message(), '立即重启安装').props.onClick()

      await vi.waitFor(() => {
        expect(deferred.install).toHaveBeenCalledTimes(1)
        expect(ElNotification.error).toHaveBeenCalledWith(expect.objectContaining({
          message: expect.stringContaining('安装更新时发生错误'),
        }))
      })

      await vi.waitFor(() => {
        const readyCalls = ElNotification.mock.calls.filter(([opts]) => opts?.title === '更新已就绪')
        expect(readyCalls.length).toBeGreaterThanOrEqual(2)
      })

      relaunch.mockResolvedValue()
      const readyCalls = ElNotification.mock.calls.filter(([opts]) => opts?.title === '更新已就绪')
      findButtonByLabel(readyCalls.at(-1)[0].message(), '立即重启安装').props.onClick()

      await vi.waitFor(() => {
        expect(relaunch).toHaveBeenCalledTimes(2)
      })
      expect(deferred.install).toHaveBeenCalledTimes(1)
    })

    function pendingReadyOptions() {
      return ElNotification.mock.calls.find(([opts]) => opts?.title === '更新已就绪')?.[0]
    }
  })
})