/**
 * 应用更新检查工具
 *
 * 从 App.vue 提取，降低组件复杂度。
 *
 * 行为说明：
 * - 发现新版本时提供“立即更新 / 稍后更新 / 忽略本次更新”三个选项
 * - “稍后更新”：本次会话不再自动提示，下次启动会再次提示
 * - “忽略本次更新”：持久化记录该版本，自动检查不再提示（手动检查仍会提示）
 * - “立即更新”：在后台下载更新，不阻塞用户继续编辑文档；
 *   下载完成后通过通知提示，由用户决定何时重启安装
 */

import { h, ref } from 'vue'
import { ElButton, ElMessageBox, ElNotification } from 'element-plus'
import { getIgnoredUpdateVersion, saveIgnoredUpdateVersion } from './store.js'

const DEBUG = import.meta.env.DEV

// 本次会话内用户选择“稍后更新”的版本
const dismissedVersions = new Set()
// 正在后台下载的更新任务 { version, promise }
let activeDownload = null
// 已下载完成、等待用户重启安装的更新 { version, update }
let pendingInstall = null
// 是否正在处理“重启安装”确认，避免重复触发
let handlingInstallConfirm = false
// 更新选择弹窗是否已打开，避免重复弹窗
let showingChoiceDialog = false
// 更新就绪通知实例
let readyNotification = null

/**
 * 重置更新检查器的内部状态（仅用于测试）
 */
export function resetUpdateCheckerState() {
  dismissedVersions.clear()
  activeDownload = null
  pendingInstall = null
  handlingInstallConfirm = false
  showingChoiceDialog = false
  readyNotification = null
}

async function closeUpdateQuietly(update) {
  try {
    await update?.close?.()
  } catch (err) {
    if (DEBUG) console.warn('[updater] failed to close update resource:', err)
  }
}

/**
 * 显示更新选择弹窗
 * @returns {Promise<'update' | 'later' | 'ignore'>}
 */
function showUpdateChoiceDialog(update, i18n) {
  let ignoreClicked = false
  const messageText = (i18n.availableMsg || '新版本 {version} 已发布，是否立即更新？').replace('{version}', update.version)

  return ElMessageBox({
    title: i18n.available || '发现新版本',
    // Element Plus 会把 message 函数渲染进默认插槽，并传入 confirm / cancel / close 动作句柄
    message: (actions) => h('div', { class: 'update-choice-message' }, [
      h('div', { class: 'update-choice-message__text' }, messageText),
      h('div', { class: 'update-choice-message__actions' }, [
        h(ElButton, {
          size: 'small',
          onClick: () => actions.cancel(),
        }, () => i18n.later || '稍后更新'),
        h(ElButton, {
          size: 'small',
          onClick: () => {
            ignoreClicked = true
            actions.close()
          },
        }, () => i18n.ignoreVersion || '忽略本次更新'),
        h(ElButton, {
          size: 'small',
          type: 'primary',
          onClick: () => actions.confirm(),
        }, () => i18n.updateNow || '立即更新'),
      ]),
    ]),
    showConfirmButton: false,
    showCancelButton: false,
    distinguishCancelAndClose: true,
    closeOnClickModal: false,
    closeOnPressEscape: true,
  }).then(
    (action) => action,
    (action) => action
  ).then((action) => {
    if (action === 'confirm') return 'update'
    if (ignoreClicked) return 'ignore'
    // 点击“稍后更新”、右上角关闭按钮或按 Esc 都视为稍后更新
    return 'later'
  })
}

/**
 * 在后台下载更新，不阻塞用户当前编辑
 */
function startBackgroundDownload(update, i18n, options = {}) {
  const version = update.version
  const percent = ref(0)
  const downloadedMB = ref('0.00')
  const totalMB = ref('')

  const downloadTask = (async () => {
    const notification = ElNotification({
      title: i18n.backgroundTitle || '后台更新中',
      type: 'info',
      duration: 0,
      showClose: true,
      message: () => h('div', { class: 'update-notification-content' }, [
        h('div', i18n.backgroundHint || '更新正在后台下载，你可以继续编辑文档；下载完成后会提示你重启安装。'),
        h('div', { class: 'update-progress-bar' }, [
          h('div', {
            class: 'update-progress-bar__inner',
            style: { width: `${percent.value}%` },
          }),
        ]),
        h('div', { class: 'update-progress-text' },
          totalMB.value
            ? `${(i18n.downloadProgress || '下载进度: {progress}%').replace('{progress}', percent.value)} (${downloadedMB.value} MB / ${totalMB.value} MB)`
            : `${downloadedMB.value} MB`
        ),
      ]),
    })

    try {
      let downloaded = 0
      let contentLength = 0
      await update.download((event) => {
        if (event.event === 'Started') {
          contentLength = event.data?.contentLength || 0
          totalMB.value = contentLength > 0 ? (contentLength / 1024 / 1024).toFixed(2) : ''
        } else if (event.event === 'Progress') {
          downloaded += event.data?.chunkLength || 0
          downloadedMB.value = (downloaded / 1024 / 1024).toFixed(2)
          percent.value = contentLength > 0 ? Math.min(100, Math.round((downloaded / contentLength) * 100)) : 0
        } else if (event.event === 'Finished') {
          percent.value = 100
        }
      })
      notification?.close?.()
      pendingInstall = { version, update }
      activeDownload = null
      showUpdateReadyNotification(version, i18n, update, options)
    } catch (err) {
      notification?.close?.()
      activeDownload = null
      await closeUpdateQuietly(update)
      ElNotification.error({
        title: i18n.error || '更新失败',
        message: (i18n.downloadErrorMsg || '下载更新时发生错误: {error}').replace('{error}', String(err)),
      })
    }
  })()

  activeDownload = { version, promise: downloadTask }
  return downloadTask
}

/**
 * 下载完成后的非阻塞通知：用户可继续编辑，准备好后再重启安装
 */
function showUpdateReadyNotification(version, i18n, update, options = {}) {
  const closeReady = () => {
    readyNotification?.close?.()
    readyNotification = null
  }

  readyNotification = ElNotification({
    title: i18n.readyTitle || '更新已就绪',
    type: 'success',
    duration: 0,
    showClose: true,
    message: () => h('div', { class: 'update-notification-content' }, [
      h('div', (i18n.readyHint || '新版本 {version} 已下载完成，重启应用即可完成安装。').replace('{version}', version)),
      h('div', { class: 'update-notification-actions' }, [
        h(ElButton, {
          size: 'small',
          type: 'primary',
          onClick: () => {
            closeReady()
            promptRestartToInstall(update, i18n, options)
          },
        }, () => i18n.restartNow || '立即重启安装'),
        h(ElButton, {
          size: 'small',
          onClick: closeReady,
        }, () => i18n.restartLater || '稍后重启'),
      ]),
    ]),
  })
}

/**
 * 确认并执行“安装 + 重启”
 */
async function promptRestartToInstall(update, i18n, options = {}) {
  if (handlingInstallConfirm) return
  handlingInstallConfirm = true
  const { hasUnsavedChanges } = options
  const reopenReady = () => showUpdateReadyNotification(update.version, i18n, update, options)

  try {
    let unsaved = false
    try {
      unsaved = typeof hasUnsavedChanges === 'function' ? !!hasUnsavedChanges() : false
    } catch (err) {
      console.error('[updater] check unsaved changes error:', err)
    }

    const message = unsaved
      ? (i18n.installConfirmUnsaved || '更新已下载完成，但当前有未保存的修改，重启应用将丢失这些修改。确定立即重启安装吗？')
      : (i18n.installConfirm || '更新已下载完成，是否立即重启应用以完成安装？')

    try {
      await ElMessageBox.confirm(message, i18n.installTitle || i18n.readyTitle || '更新就绪', {
        confirmButtonText: i18n.restartNow || '立即重启安装',
        cancelButtonText: i18n.restartLater || '稍后重启',
        type: unsaved ? 'warning' : 'info',
      })
    } catch {
      reopenReady()
      return
    }

    try {
      if (!pendingInstall?.installed) {
        await update.install()
        if (pendingInstall) pendingInstall.installed = true
      }
      const { relaunch } = await import('@tauri-apps/plugin-process')
      await relaunch()
      pendingInstall = null
    } catch (err) {
      ElNotification.error({
        title: i18n.error || '更新失败',
        message: (i18n.installErrorMsg || '安装更新时发生错误: {error}').replace('{error}', String(err)),
      })
      reopenReady()
    }
  } finally {
    handlingInstallConfirm = false
  }
}

/**
 * 检查应用更新
 *
 * @param {Object} options
 * @param {Object} options.i18n - updater 相关的国际化文本
 * @param {boolean} [options.manual=false] - 是否手动触发（手动时无更新会提示）
 * @param {Function} [options.hasUnsavedChanges] - 返回当前是否存在未保存文档，用于重启安装前提示
 */
export async function checkForUpdate({ i18n = {}, manual = false, hasUnsavedChanges } = {}) {
  const updaterI18n = i18n || {}

  try {
    // 已有后台下载任务：不重复检查、不阻塞用户
    if (activeDownload) {
      if (manual) {
        ElNotification.info({
          title: updaterI18n.backgroundTitle || '后台更新中',
          message: (updaterI18n.backgroundDownloading || '正在后台下载新版本 {version}，你可以继续编辑文档。').replace('{version}', activeDownload.version),
        })
      }
      return
    }

    // 更新已下载完成：手动检查时直接引导用户重启安装
    if (pendingInstall) {
      if (manual) {
        await promptRestartToInstall(pendingInstall.update, updaterI18n, { hasUnsavedChanges })
      }
      return
    }

    const { check } = await import('@tauri-apps/plugin-updater')

    if (DEBUG) console.log('[updater] checking for update...')
    const update = await check()
    if (DEBUG) console.log('[updater] check result:', update)

    if (!update) {
      if (manual) {
        ElNotification.info({ title: updaterI18n.noUpdate || '检查更新', message: updaterI18n.noUpdateMsg || '当前版本已是最新' })
      }
      return
    }

    // 自动检查时，跳过用户已选择“稍后更新”或已忽略的版本
    if (!manual) {
      if (dismissedVersions.has(update.version)) {
        await closeUpdateQuietly(update)
        return
      }
      const ignoredVersion = await getIgnoredUpdateVersion()
      if (ignoredVersion === update.version) {
        if (DEBUG) console.log('[updater] version ignored by user:', update.version)
        await closeUpdateQuietly(update)
        return
      }
    }

    if (showingChoiceDialog) {
      await closeUpdateQuietly(update)
      return
    }

    showingChoiceDialog = true
    let choice = 'later'
    try {
      choice = await showUpdateChoiceDialog(update, updaterI18n)
    } finally {
      showingChoiceDialog = false
    }

    if (choice === 'update') {
      // 启动后台下载后立即返回，不阻塞用户继续编辑文档
      void startBackgroundDownload(update, updaterI18n, { hasUnsavedChanges })
      return
    }

    dismissedVersions.add(update.version)
    if (choice === 'ignore') {
      await saveIgnoredUpdateVersion(update.version)
    }
    await closeUpdateQuietly(update)
  } catch (err) {
    console.error('[updater] check error:', err)
    if (manual) {
      ElNotification.error({ title: updaterI18n.error || '更新失败', message: (updaterI18n.errorMsg || '检查更新时发生错误: {error}').replace('{error}', String(err)) })
    }
  }
}