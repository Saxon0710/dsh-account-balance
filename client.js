/* global window, document, navigator, Node */
/**
 * Sidebar account balance for DeepSeek Harness Desktop.
 *
 * The signed-in launcher occupies the shipped `settings.launcher` single slot
 * at a lower priority than the stock account menu. Signed-out and access-
 * revoked states leave the stock occupant in place. The signed-in menu keeps
 * the stock entry points (Settings, Feedback, Sign out) and the sign-out
 * impact check, while adding a balance button beside the account name.
 */
window.__ModuleLoader__.load({
  id: 'dsh-account-balance',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const {
      useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
    } = React
    const h = React.createElement
    const createPortal = ReactDOM.createPortal
    const NS = 'account.balance'
    const REFRESH_INTERVAL_MS = 60_000
    const YIELD_FALLBACK_MS = 900
    const DEFAULT_CONTACT_FORM_URL = 'https://trtgsjkv6r.feishu.cn/share/base/form/shrcnlCoGElW7MQznGy9r3YYXcg?hide_uid=1&hide_device_info=1&hide_harness_version=1'

    const en = {
      menu: 'Account menu',
      settings: 'Settings',
      contactUs: 'Feedback',
      signOut: 'Sign out',
      cancel: 'Cancel',
      close: 'Close',
      failed: 'Could not complete the operation. Try again.',
      signedIn: 'Signed in to DeepSeek',
      balanceTooltip: 'Topped-up balance {amount}. Open Account & balance settings.',
      balanceLoading: 'Loading topped-up balance…',
      retry: 'Retry',
      balanceRetryTitle: 'Could not load your topped-up balance. Click to retry.',
      modelSignInRequired: 'Model unavailable. Please sign in and try again.',
      sessionExpired: 'You have signed out of your account, please log in again.',
      signOutUnknownDescription: 'Could not check running tasks. Signing out may interrupt tasks using this account. Sign out now?',
      signOutDescription: 'Signing out will not delete any data. You can sign in to this account again.',
      signOutRunningDescription: 'Tasks are currently running. Signing out will interrupt them. Sign out now?',
    }
    const zh = {
      menu: '账号菜单',
      settings: '设置',
      contactUs: '意见反馈',
      signOut: '退出登录',
      cancel: '取消',
      close: '关闭',
      failed: '操作未完成，请重试。',
      signedIn: '已登录 DeepSeek',
      balanceTooltip: '充值余额 {amount} · 点击打开账号与余额',
      balanceLoading: '正在读取充值余额…',
      retry: '重试',
      balanceRetryTitle: '充值余额读取失败，点击重试',
      modelSignInRequired: '当前模型暂不可用，请登录后再试',
      sessionExpired: '登录信息已失效，请重新登录',
      signOutUnknownDescription: '暂时无法确认任务状态。退出登录可能会中断使用此账号的任务，是否继续？',
      signOutDescription: '退出登录不会丢失任何数据，你仍可以登录此账号。',
      signOutRunningDescription: '当前有进程正在执行中，点击“退出登录”，将会打断进程，是否即刻退出登录？',
    }

    const CSS = `
.dsh-ab-root { flex: 1; min-width: 0; }
.dsh-ab-root[data-inset='true'] { margin-inline: 2px; }
.dsh-ab-row { display: flex; align-items: center; width: 100%; height: 44px; padding: 6px; box-sizing: border-box; border-radius: var(--dsw-radius-md, 12px); color: var(--dsw-alias-label-primary); }
@media (hover: hover) {
  .dsh-ab-row:hover { background-color: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent)); }
}
.dsh-ab-main { display: flex; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 92px; height: 100%; padding: 0; border: 0; border-radius: var(--dsw-radius-sm, 8px); background: transparent; color: inherit; font: inherit; font-size: 14px; line-height: 22px; cursor: pointer; text-align: left; user-select: none; }
.dsh-ab-main:focus-visible, .dsh-ab-balance:focus-visible, .dsh-ab-trigger:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
.dsh-ab-avatar { display: flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; border-radius: 50%; background: var(--dsw-alias-bg-skeleton, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-secondary); overflow: hidden; }
.dsh-ab-avatar-img { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
.dsh-ab-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-ab-balance { display: inline-flex; align-items: center; justify-content: center; flex: none; margin-left: 2px; padding: 4px 6px; min-height: 28px; box-sizing: border-box; border: 0; border-radius: var(--dsw-radius-sm, 8px); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; white-space: nowrap; max-width: min(112px, calc(100% - 92px)); }
.dsh-ab-balance-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
button.dsh-ab-balance { cursor: pointer; }
button.dsh-ab-balance:hover { color: var(--dsw-alias-label-primary); background-color: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent)); }
button.dsh-ab-balance:focus-visible { outline-offset: 0; }
.dsh-ab-balance.is-loading { opacity: 0.7; letter-spacing: 1px; }
.dsh-ab-balance.is-failed { color: var(--dsw-alias-state-error-primary); }
.dsh-ab-amount + .dsh-ab-amount::before { content: ' + '; white-space: pre; }
.dsh-ab-trigger { user-select: none; display: flex; align-items: center; justify-content: center; flex: none; width: 36px; height: 36px; padding: 0; border: 0; border-radius: var(--dsw-radius-md, 12px); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; cursor: pointer; }
@media (hover: hover) {
  .dsh-ab-trigger:hover { background-color: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent)); }
}
.dsh-ab-menu { position: fixed; z-index: 1100; box-sizing: border-box; display: flex; flex-direction: column; gap: 0; max-width: min(280px, calc(100vw - 16px)); padding: 4px; border: 0; border-radius: var(--dsw-radius-lg, 16px); background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-overlay)); color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-elevation-prominent, 0 10px 32px rgba(0, 0, 0, 0.24)); backdrop-filter: var(--dsw-menu-backdrop-filter, blur(20px)); }
.dsh-ab-menu-item { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 6px 8px; border: 0; border-radius: var(--dsw-radius-md, 12px); background: transparent; color: inherit; font: inherit; font-size: 13px; line-height: 20px; text-align: left; cursor: pointer; box-sizing: border-box; }
.dsh-ab-menu-item:hover:not(:disabled), .dsh-ab-menu-item:focus-visible { background-color: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent)); outline: none; }
.dsh-ab-menu-item:disabled { opacity: 0.4; cursor: not-allowed; }
.dsh-ab-menu-icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 14px; height: 14px; color: var(--dsw-alias-label-secondary); }
.dsh-ab-menu-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-ab-shortcut { flex: none; display: inline-flex; align-items: center; gap: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; white-space: nowrap; }
.dsh-ab-shortcut kbd { font: inherit; }
.dsh-ab-overlay { position: fixed; inset: 0; z-index: 1200; display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.24)); backdrop-filter: var(--dsw-mask-blur, blur(2px)); }
.dsh-ab-dialog { box-sizing: border-box; width: min(380px, 100%); padding: 22px 24px 24px; border: 0; border-radius: var(--dsw-radius-panel, 28px); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-elevation-prominent, 0 16px 48px rgba(0, 0, 0, 0.3)); outline: none; }
.dsh-ab-dialog-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.dsh-ab-dialog-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
.dsh-ab-dialog-close { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 6px; border: 0; border-radius: var(--dsw-radius-sm, 8px); background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer; box-sizing: border-box; }
.dsh-ab-dialog-close:hover:not(:disabled) { background-color: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent)); }
.dsh-ab-dialog-close:disabled { opacity: 0.4; cursor: not-allowed; }
.dsh-ab-dialog-description { margin: 0 0 18px; color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 22px; }
.dsh-ab-dialog-description.is-error { margin-top: -8px; color: var(--dsw-alias-state-error-primary); }
.dsh-ab-dialog-actions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }
.dsh-ab-button { box-sizing: border-box; min-width: 72px; height: 36px; padding: 0 14px; border-radius: var(--dsw-radius-md, 12px); font: inherit; font-size: 14px; line-height: 22px; cursor: pointer; }
.dsh-ab-button:disabled { opacity: 0.4; cursor: not-allowed; }
.dsh-ab-button.is-primary { border: 0; background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary)); color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-layer-1)); font-weight: 500; }
.dsh-ab-button.is-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary)); }
.dsh-ab-button.is-outline { border: 0.5px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-primary); }
.dsh-ab-button.is-outline:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent)); }
.dsh-ab-toast { position: fixed; top: 40px; left: 50%; transform: translateX(-50%); z-index: 1300; box-sizing: border-box; width: max-content; max-width: min(640px, calc(100vw - 48px)); padding: 12px 16px; pointer-events: none; border: 0; border-radius: var(--dsw-radius-lg, 16px); background: var(--dsw-alias-toast-bg, var(--dsw-alias-bg-overlay)); color: var(--dsw-alias-toast-label, var(--dsw-alias-label-primary)); box-shadow: var(--dsw-shadow-lv3, 0 8px 28px rgba(0, 0, 0, 0.22)); font-size: 14px; line-height: 22px; text-align: left; }
`

    /** English fallback when a slot renderer does not supply a bound translator. */
    const fallbackT = key => en[key] ?? key

    /**
     * Format a decimal balance using the stock account page's rules: grouped
     * thousands, two decimals, floor for positive values, and half-up for
     * negative values (big.js's default). Decimal strings are handled with
     * BigInt so large or scientific-notation server values keep their digits.
     */
    function formatBalance(amount, symbol) {
      const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i.exec(String(amount).trim())
      if (match === null) return symbol + '--'
      const negative = match[1] === '-'
      const integer = match[2] ?? ''
      const fraction = match[3] ?? match[4] ?? ''
      const digits = (integer + fraction).replace(/^0+/, '')
      if (digits === '') return symbol + '0.00'
      const exponent = Number(match[5] ?? '0') - fraction.length + 2
      if (!Number.isFinite(exponent) || Math.abs(exponent) > 1000) return symbol + '--'
      const magnitude = BigInt(digits)
      let cents
      let remainder = 0n
      let divisor = 1n
      if (exponent >= 0) {
        cents = magnitude * (10n ** BigInt(exponent))
      } else {
        divisor = 10n ** BigInt(-exponent)
        cents = magnitude / divisor
        remainder = magnitude % divisor
      }
      if (cents === 0n) {
        if (negative) return remainder === 0n ? symbol + '0.00' : '-' + symbol + '0.01'
        return '<' + symbol + '0.01'
      }
      if (negative) {
        // big.js's default rounding mode rounds negative half-cents away from zero.
        if (remainder !== 0n && remainder * 2n >= divisor) cents += 1n
        return '-' + symbol + groupCents(cents)
      }
      return symbol + groupCents(cents)
    }

    function groupCents(cents) {
      const raw = cents.toString().padStart(3, '0')
      const integer = raw.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      return integer + '.' + raw.slice(-2)
    }

    function readContactConfig() {
      const raw = globalThis.__DSH_CONTACT_CONFIG__
      const url = raw !== null && typeof raw === 'object' && typeof raw.contactFormUrl === 'string'
        && /^https:\/\/[^/\s]+\//.test(raw.contactFormUrl) ? raw.contactFormUrl : DEFAULT_CONTACT_FORM_URL
      const source = raw !== null && typeof raw === 'object' && typeof raw.contactSource === 'string' ? raw.contactSource : ''
      return { contactFormUrl: url, contactSource: source }
    }

    /** Build the same credential-free feedback URL as the stock account menu. */
    function contactUrl(config, context) {
      const url = new URL(config.contactFormUrl)
      const ratio = Number.isFinite(context.pixelRatio) ? context.pixelRatio : 1
      const width = Math.round(context.width * ratio)
      const height = Math.round(context.height * ratio)
      const deviceInfo = [context.deviceInfo]
      if (width > 0 && height > 0) deviceInfo.push('screen_resolution=' + width + 'x' + height)
      const fields = {
        uid: context.uid,
        source: config.contactSource,
        harness_version: context.version,
        device_info: deviceInfo.filter(Boolean).join('; '),
      }
      for (const [name, value] of Object.entries(fields)) {
        url.searchParams.set('hide_' + name, '1')
        url.searchParams.delete('prefill_' + name)
        if (value) url.searchParams.set('prefill_' + name, value)
      }
      for (const name of ['os_version', 'device_brand', 'app_locale', 'screen_resolution', 'app_version', 'device_model']) {
        url.searchParams.delete('prefill_' + name)
        url.searchParams.delete('hide_' + name)
      }
      return url.href
    }

    function Icon({ size = 14, children }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false',
      }, React.Children.toArray(children))
    }

    function IconSettings() {
      return h(Icon, null,
        h('path', { d: 'M6.6 1.8h2.8l.4 1.7c.4.1.8.3 1.1.5l1.5-.8 1.9 1.9-.8 1.5c.2.4.4.7.5 1.1l1.7.4v2.8l-1.7.4c-.1.4-.3.8-.5 1.1l.8 1.5-1.9 1.9-1.5-.8c-.4.2-.7.4-1.1.5l-.4 1.7H6.6l-.4-1.7c-.4-.1-.8-.3-1.1-.5l-1.5.8-1.9-1.9.8-1.5c-.2-.4-.4-.7-.5-1.1l-1.7-.4V7.8l1.7-.4c.1-.4.3-.8.5-1.1l-.8-1.5 1.9-1.9 1.5.8c.4-.2.7-.4 1.1-.5l.4-1.7Z' }),
        h('circle', { cx: 8, cy: 8, r: 2.2 }))
    }

    function IconFeedback() {
      return h(Icon, null,
        h('path', { d: 'M14 2 9.2 14 7.2 8.8 2 6.8 14 2Z' }),
        h('path', { d: 'M14 2 7.2 8.8' }))
    }

    function IconLogout() {
      return h(Icon, null,
        h('path', { d: 'M6 2H3.5C2.67 2 2 2.67 2 3.5v9C2 13.33 2.67 14 3.5 14H6' }),
        h('path', { d: 'M6 8h8M11 5l3 3-3 3' }))
    }

    function IconUser({ size = 16 }) {
      return h(Icon, { size },
        h('circle', { cx: 8, cy: 5.5, r: 2.6 }),
        h('path', { d: 'M3 13.8c.5-2.6 2.5-4 5-4s4.5 1.4 5 4' }))
    }

    function IconClose() {
      return h(Icon, null, h('path', { d: 'M3 3l10 10M13 3 3 13' }))
    }

    function AccountAvatar({ url }) {
      const [failedUrl, setFailedUrl] = useState(null)
      useEffect(() => { setFailedUrl(null) }, [url])
      const showImage = typeof url === 'string' && url !== '' && failedUrl !== url
      return h('span', { className: 'dsh-ab-avatar' },
        showImage
          ? h('img', {
            className: 'dsh-ab-avatar-img', src: url, alt: '', referrerPolicy: 'no-referrer', draggable: false,
            onError: () => { setFailedUrl(url) },
          })
          : h(IconUser, { size: 16 }))
    }

    function NoticeToast({ text, onDone }) {
      const doneRef = useRef(onDone)
      doneRef.current = onDone
      useEffect(() => {
        const timer = window.setTimeout(() => { doneRef.current() }, 4200)
        return () => { window.clearTimeout(timer) }
      }, [])
      return createPortal(h('div', { className: 'dsh-ab-toast', role: 'alert' }, text), document.body)
    }

    /** Persistent overlay owner: notices survive account launcher unmounts. */
    function NoticeLayer({ t, notices }) {
      const notice = useSyncExternalStore(notices.subscribe, notices.getSnapshot, notices.getSnapshot)
      const dismiss = useCallback(() => { notices.dismiss(notice?.key) }, [notices, notice?.key])
      if (notice === null) return null
      return h(NoticeToast, { key: notice.key, text: t(notice.messageKey), onDone: dismiss })
    }

    function SignOutDialog({ running, busy, failed, onCancel, onConfirm, t }) {
      const dialogRef = useRef(null)
      const cancelRef = useRef(null)
      const restoreRef = useRef(null)

      useEffect(() => {
        restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        const frame = window.requestAnimationFrame(() => { cancelRef.current?.focus() })
        return () => {
          window.cancelAnimationFrame(frame)
          const restore = restoreRef.current
          if (restore !== null && document.contains(restore) && typeof restore.focus === 'function') restore.focus()
        }
      }, [])

      useEffect(() => {
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            if (!busy) onCancel()
            return
          }
          if (event.key !== 'Tab') return
          const root = dialogRef.current
          if (root === null) return
          const focusable = Array.from(root.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'))
          if (focusable.length === 0) {
            event.preventDefault()
            root.focus()
            return
          }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = document.activeElement
          if (!root.contains(active)) {
            event.preventDefault()
            ;(event.shiftKey ? last : first).focus()
          } else if (event.shiftKey && active === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && active === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => { document.removeEventListener('keydown', onKeyDown) }
      }, [busy, onCancel])

      const descriptionKey = running === 'unknown'
        ? 'signOutUnknownDescription'
        : running ? 'signOutRunningDescription' : 'signOutDescription'

      return createPortal(h('div', {
        className: 'dsh-ab-overlay', role: 'presentation',
        onMouseDown: (event) => { if (event.target === event.currentTarget && !busy) onCancel() },
      }, h('div', {
        ref: dialogRef, className: 'dsh-ab-dialog', role: 'dialog', 'aria-modal': 'true',
        'aria-labelledby': 'dsh-ab-signout-title', tabIndex: -1,
      },
      h('div', { className: 'dsh-ab-dialog-header' },
        h('h2', { id: 'dsh-ab-signout-title', className: 'dsh-ab-dialog-title' }, t('signOut')),
        h('button', {
          type: 'button', className: 'dsh-ab-dialog-close', 'aria-label': t('close'), disabled: busy, onClick: onCancel,
        }, h(IconClose))),
      h('p', { className: 'dsh-ab-dialog-description' }, t(descriptionKey)),
      failed && h('p', { className: 'dsh-ab-dialog-description is-error', role: 'alert' }, t('failed')),
      h('div', { className: 'dsh-ab-dialog-actions' },
        h('button', {
          ref: cancelRef, type: 'button', className: 'dsh-ab-button is-outline', disabled: busy, onClick: onCancel,
        }, t('cancel')),
        h('button', {
          type: 'button', className: 'dsh-ab-button is-primary', disabled: busy, onClick: onConfirm,
        }, t('signOut'))))), document.body)
    }

    function AccountMenuLayer({ anchorRef, returnFocusRef, menuId, menuLabel, items, onSelect, onClose }) {
      const menuRef = useRef(null)
      const [placement, setPlacement] = useState({ left: 8, width: 160, bottom: 8 })

      const updatePlacement = useCallback(() => {
        const anchor = anchorRef.current
        if (anchor === null) return
        const rect = anchor.getBoundingClientRect()
        const viewportWidth = window.innerWidth
        const viewportHeight = window.innerHeight
        const width = Math.max(160, Math.min(rect.width, viewportWidth - 16, 280))
        const left = Math.min(Math.max(8, rect.left), Math.max(8, viewportWidth - width - 8))
        const above = rect.top - 6
        const below = rect.bottom + 6
        setPlacement(above >= 124
          ? { left, width, bottom: Math.max(8, viewportHeight - rect.top + 6) }
          : { left, width, top: Math.min(below, Math.max(8, viewportHeight - 124)) })
      }, [anchorRef])

      useLayoutEffect(() => {
        updatePlacement()
        window.addEventListener('resize', updatePlacement)
        window.addEventListener('scroll', updatePlacement, true)
        return () => {
          window.removeEventListener('resize', updatePlacement)
          window.removeEventListener('scroll', updatePlacement, true)
        }
      }, [updatePlacement])

      useEffect(() => {
        const menu = menuRef.current
        const first = menu?.querySelector('[role="menuitem"]:not(:disabled)')
        first?.focus()
        const onPointerDown = (event) => {
          const target = event.target
          if (!(target instanceof Node)) return
          if (menuRef.current?.contains(target) || anchorRef.current?.contains(target)) return
          onClose()
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        return () => { document.removeEventListener('pointerdown', onPointerDown, true) }
      }, [anchorRef, onClose])

      const onKeyDown = useCallback((event) => {
        const menu = menuRef.current
        if (menu === null) return
        if (event.key === 'Escape' || (event.key === 'Tab' && event.shiftKey)) {
          event.preventDefault()
          event.stopPropagation()
          onClose()
          returnFocusRef.current?.focus()
          return
        }
        if (event.key === 'Tab') {
          const active = document.activeElement
          if (active instanceof Element && active.getAttribute('role') === 'menuitem') {
            event.preventDefault()
            if (active.getAttribute('aria-disabled') === 'true') {
              onClose()
              returnFocusRef.current?.focus()
              return
            }
            active.click()
          }
          return
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
        const buttons = Array.from(menu.querySelectorAll('[role="menuitem"]:not(:disabled)'))
        if (buttons.length === 0) return
        event.preventDefault()
        const current = buttons.indexOf(document.activeElement)
        let next = 0
        if (event.key === 'End') next = buttons.length - 1
        else if (event.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % buttons.length
        else if (event.key === 'ArrowUp') next = current < 0 ? buttons.length - 1 : (current - 1 + buttons.length) % buttons.length
        buttons[next]?.focus()
      }, [onClose, returnFocusRef])

      return createPortal(h('div', {
        ref: menuRef, id: menuId, className: 'dsh-ab-menu', role: 'menu', 'aria-label': menuLabel,
        style: placement, onKeyDown,
      }, items.map(item => h('button', {
        key: item.id, type: 'button', role: 'menuitem', className: 'dsh-ab-menu-item',
        disabled: item.disabled === true, tabIndex: -1, onClick: () => { onSelect(item.id) },
        ...(typeof item.shortcut?.aria === 'string' ? { 'aria-keyshortcuts': item.shortcut.aria } : {}),
      },
      h('span', { className: 'dsh-ab-menu-icon', 'aria-hidden': 'true' }, item.icon),
      h('span', { className: 'dsh-ab-menu-label' }, item.label),
      item.shortcut === undefined || item.shortcut.keys.length === 0
        ? null
        : h('span', { className: 'dsh-ab-shortcut', 'aria-hidden': 'true' },
          item.shortcut.keys.map((key, index) => h('kbd', { key: index }, key)))))), document.body)
    }

    function BalanceAccountLauncher({ wide, settingsOpen, settingsShortcut, openSettings, t, accountBalance }) {
      if (accountBalance === undefined || accountBalance === null) return null
      const { model, actions } = accountBalance
      return h(BalanceAccountLauncherView, {
        key: 'account-balance-launcher', wide, settingsOpen, settingsShortcut, openSettings, t: t ?? fallbackT, model, actions,
      })
    }

    function BalanceAccountLauncherView({ wide, settingsOpen, settingsShortcut, openSettings, t, model, actions }) {
      const state = useSyncExternalStore(model.subscribe, model.getSnapshot, model.getSnapshot)
      const rootRef = useRef(null)
      const mainRef = useRef(null)
      const [open, setOpen] = useState(false)
      const [busy, setBusy] = useState(false)
      const [signOutImpact, setSignOutImpact] = useState(undefined)
      const [signOutBusy, setSignOutBusy] = useState(false)
      const [signOutFailed, setSignOutFailed] = useState(false)
      const menuId = useId()

      useEffect(() => {
        actions.reportSettingsOpen(Boolean(settingsOpen))
      }, [actions, settingsOpen])

      const requestSignOut = useCallback(async () => {
        if (busy) return
        setBusy(true)
        let running
        try {
          running = await actions.hasRunningAccountTasks()
        } catch (_error) {
          running = 'unknown'
        }
        mainRef.current?.focus()
        setOpen(false)
        setSignOutFailed(false)
        setSignOutImpact(running)
        setBusy(false)
      }, [actions, busy])

      const selectMenuItem = useCallback((id) => {
        if (id === 'signout') {
          void requestSignOut()
          return
        }
        setOpen(false)
        mainRef.current?.focus()
        if (id === 'settings') {
          openSettings()
        } else if (id === 'contact') {
          actions.contactUs()
        }
      }, [actions, openSettings, requestSignOut])

      const closeMenu = useCallback(() => { setOpen(false) }, [])
      const cancelSignOut = useCallback(() => {
        if (signOutBusy) return
        setSignOutImpact(undefined)
        setSignOutFailed(false)
      }, [signOutBusy])
      const confirmSignOut = useCallback(async () => {
        setSignOutBusy(true)
        setSignOutFailed(false)
        try {
          await actions.signOut()
          setSignOutImpact(undefined)
        } catch (_error) {
          setSignOutFailed(true)
        } finally {
          setSignOutBusy(false)
        }
      }, [actions])
      const openAccountBalance = useCallback(() => {
        setOpen(false)
        openSettings('account')
      }, [openSettings])
      const retry = useCallback(() => {
        actions.refresh()
        mainRef.current?.focus()
      }, [actions])

      const items = useMemo(() => [
        { id: 'settings', label: t('settings'), icon: h(IconSettings), shortcut: settingsShortcut },
        { id: 'contact', label: t('contactUs'), icon: h(IconFeedback) },
        { id: 'signout', label: t('signOut'), icon: h(IconLogout), disabled: busy },
      ], [busy, settingsShortcut, t])

      if (!state.signedIn) return null
      const profile = state.profile
      const label = profile.status === 'ready'
        ? (profile.value.name ?? profile.value.contact ?? t('signedIn'))
        : profile.status === 'failed' ? t('signedIn') : ''
      const avatarUrl = profile.status === 'ready' ? profile.value.avatarUrl : null

      let balanceNode
      let balanceText = ''
      if (state.balance.status === 'ready' && state.balance.wallets.length > 0) {
        const amounts = state.balance.wallets.map(wallet => formatBalance(wallet.balance, wallet.currency === 'CNY' ? '¥' : '$'))
        balanceText = amounts.join(' + ')
        const detail = t('balanceTooltip').replace('{amount}', balanceText)
        balanceNode = h('button', {
          type: 'button', className: 'dsh-ab-balance', title: detail, 'aria-label': detail, onClick: openAccountBalance,
        }, h('span', { className: 'dsh-ab-balance-text' },
          state.balance.wallets.map((wallet, index) => h('span', {
            key: wallet.currency + '-' + index, className: 'dsh-ab-amount',
          }, amounts[index]))))
      } else if (state.balance.status === 'failed') {
        balanceNode = h('button', {
          type: 'button', className: 'dsh-ab-balance is-failed', title: t('balanceRetryTitle'),
          'aria-label': t('balanceRetryTitle'), onClick: retry,
        }, t('retry'))
      } else {
        balanceNode = h('span', {
          className: 'dsh-ab-balance is-loading', role: 'status', 'aria-live': 'polite',
          title: t('balanceLoading'), 'aria-label': t('balanceLoading'),
        }, '…')
      }

      const avatar = h(AccountAvatar, { url: avatarUrl })

      return h(React.Fragment, null,
        h('div', {
          ref: rootRef, className: 'dsh-ab-root', 'data-inset': wide ? 'true' : 'false',
        }, wide
          ? h('div', { className: 'dsh-ab-row' },
            h('button', {
              ref: mainRef, type: 'button', className: 'dsh-ab-main', 'aria-label': t('menu'),
              'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': menuId,
              onClick: () => { setOpen(value => !value) },
            }, avatar, h('span', { className: 'dsh-ab-label' }, label)),
            balanceNode)
          : h('button', {
            ref: mainRef, type: 'button', className: 'dsh-ab-trigger', 'aria-label': t('menu'),
            'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': menuId,
            onClick: () => { setOpen(value => !value) },
          }, avatar)),
        open && h(AccountMenuLayer, {
          anchorRef: rootRef, returnFocusRef: mainRef, menuId, menuLabel: t('menu'), items,
          onSelect: selectMenuItem, onClose: closeMenu,
        }),
        signOutImpact !== undefined && h(SignOutDialog, {
          running: signOutImpact, busy: signOutBusy, failed: signOutFailed,
          onCancel: cancelSignOut, onConfirm: confirmSignOut, t,
        }))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.account', 'accountUi'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'account-balance: dictionaries')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.dshPlugin = 'dsh-account-balance'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'account-balance: styles')

        const contactConfig = readContactConfig()
        const initialView = ctx.accountUi.getSnapshot().view
        const initiallySignedIn = initialView?.status === 'credential-stored'
        let modelState = {
          signedIn: initiallySignedIn,
          profile: { status: initiallySignedIn ? 'loading' : 'idle' },
          balance: { status: initiallySignedIn ? 'loading' : 'idle' },
        }
        const listeners = new Set()
        const emit = () => {
          for (const listener of Array.from(listeners)) listener()
        }
        const setModelState = (patch) => {
          modelState = { ...modelState, ...patch }
          emit()
        }
        let revision = 0
        let refreshing
        let disposed = false
        let settingsWasOpen = false
        let yielding = false
        let yieldFallback
        let yieldRecovery
        let unregisterEntry
        let slotLive = false

        function clientMetadata() {
          return ctx.accountUi.clientMetadata(ctx.locale.getSnapshot().active)
        }

        function readProfile(generation) {
          return (async () => {
            let next
            try {
              const result = await ctx.remote.account.getProfile(clientMetadata())
              if (generation !== revision || disposed) return
              next = result.ok && result.value?.status === 'ready'
                ? { status: 'ready', value: result.value.value }
                : { status: 'failed' }
            } catch (_error) {
              if (generation !== revision || disposed) return
              next = { status: 'failed' }
            }
            if (generation !== revision || disposed) return
            setModelState({ profile: next })
          })()
        }

        function readBalance(generation) {
          return (async () => {
            let next
            try {
              const result = await ctx.remote.account.getBalance(clientMetadata())
              if (generation !== revision || disposed) return
              if (result.ok && result.value?.status === 'ready' && result.value.value.length > 0) {
                next = { status: 'ready', wallets: result.value.value }
              } else {
                next = { status: 'failed' }
              }
            } catch (_error) {
              if (generation !== revision || disposed) return
              next = { status: 'failed' }
            }
            if (generation !== revision || disposed) return
            setModelState({ balance: next })
          })()
        }

        function refresh() {
          if (disposed || !modelState.signedIn) return Promise.resolve()
          if (refreshing !== undefined) return refreshing
          const generation = revision
          if (modelState.profile.status !== 'ready' || modelState.balance.status !== 'ready') {
            setModelState({
              profile: modelState.profile.status === 'ready' ? modelState.profile : { status: 'loading' },
              balance: modelState.balance.status === 'ready' ? modelState.balance : { status: 'loading' },
            })
          }
          const request = Promise.all([readProfile(generation), readBalance(generation)]).then(() => undefined)
          refreshing = request
          void request.finally(() => { if (refreshing === request) refreshing = undefined })
          return request
        }

        function endYieldSoon() {
          if (!yielding) return
          if (yieldFallback !== undefined) window.clearTimeout(yieldFallback)
          if (yieldRecovery !== undefined) window.clearTimeout(yieldRecovery)
          yieldRecovery = window.setTimeout(() => {
            yieldFallback = undefined
            yieldRecovery = undefined
            yielding = false
            emit()
          }, 120)
        }

        function reportSettingsOpen(open) {
          if (open === settingsWasOpen) return
          settingsWasOpen = open
          if (!open) return
          // Opening Settings in the stock menu is what makes the account page
          // re-read profile and balance. Briefly step aside so the stock menu
          // still performs that refresh, then restore the balance launcher.
          void refresh()
          if (!yielding) {
            yielding = true
            emit()
            if (yieldFallback !== undefined) window.clearTimeout(yieldFallback)
            if (yieldRecovery !== undefined) window.clearTimeout(yieldRecovery)
            yieldRecovery = undefined
            yieldFallback = window.setTimeout(() => {
              yieldFallback = undefined
              if (!yielding) return
              yielding = false
              emit()
            }, YIELD_FALLBACK_MS)
          }
        }

        function onAccountChange(nextState, reset) {
          if (disposed) return
          const nextSignedIn = nextState?.view?.status === 'credential-stored'
          if (!nextSignedIn) {
            revision += 1
            refreshing = undefined
            yielding = false
            if (yieldFallback !== undefined) window.clearTimeout(yieldFallback)
            if (yieldRecovery !== undefined) window.clearTimeout(yieldRecovery)
            yieldFallback = undefined
            yieldRecovery = undefined
            if (!modelState.signedIn && modelState.profile.status === 'idle' && modelState.balance.status === 'idle') return
            modelState = { signedIn: false, profile: { status: 'idle' }, balance: { status: 'idle' } }
            emit()
            return
          }
          if (reset || !modelState.signedIn) {
            revision += 1
            refreshing = undefined
            yielding = false
            if (yieldFallback !== undefined) window.clearTimeout(yieldFallback)
            if (yieldRecovery !== undefined) window.clearTimeout(yieldRecovery)
            yieldFallback = undefined
            yieldRecovery = undefined
            modelState = { signedIn: true, profile: { status: 'loading' }, balance: { status: 'loading' } }
            emit()
            void refresh()
          }
        }

        const model = {
          getSnapshot: () => modelState,
          subscribe(listener) {
            listeners.add(listener)
            return () => { listeners.delete(listener) }
          },
        }

        const actions = {
          refresh: () => { void refresh() },
          reportSettingsOpen,
          async contactUs() {
            const profile = modelState.profile.status === 'ready' ? modelState.profile.value : null
            const context = {
              uid: profile === null ? null : profile.id,
              version: typeof process !== 'undefined' && process !== null && process.env ? process.env.DSH_CLIENT_VERSION : undefined,
              width: window.screen.width, height: window.screen.height, pixelRatio: window.devicePixelRatio,
            }
            const finish = (deviceInfo) => {
              window.open(contactUrl(contactConfig, { ...context, deviceInfo }), '_blank', 'noopener,noreferrer')
            }
            const readDeviceInfo = globalThis.dshDesktop?.deviceInfo
            if (typeof readDeviceInfo !== 'function') {
              finish(navigator.userAgent)
              return
            }
            let deviceInfo = ''
            try {
              const value = await readDeviceInfo()
              if (typeof value === 'string') deviceInfo = value
            } catch (_error) {
              // Native device details are optional for the feedback form.
            }
            finish(deviceInfo)
          },
          async hasRunningAccountTasks() {
            const result = await ctx.remote.account.hasRunningAccountTasks()
            if (!result.ok) throw new Error('account task query failed')
            return result.value
          },
          async signOut() {
            const result = await ctx.remote.account.signOut(clientMetadata())
            if (!result.ok) throw result.error ?? new Error('account sign out failed')
          },
        }

        const injected = { accountBalance: { model, actions } }

        // Notices belong to a persistent overlay, not to the removable launcher:
        // the host emits session-expired just before publishing signed-out.
        let noticeState = null
        let noticeSequence = 0
        const noticeListeners = new Set()
        const notifyNotices = () => {
          for (const listener of Array.from(noticeListeners)) listener()
        }
        const notices = {
          getSnapshot: () => noticeState,
          subscribe(listener) {
            noticeListeners.add(listener)
            return () => { noticeListeners.delete(listener) }
          },
          show(messageKey) {
            noticeSequence += 1
            noticeState = { key: noticeSequence, messageKey }
            notifyNotices()
          },
          dismiss(key) {
            if (key === undefined || noticeState?.key !== key) return
            noticeState = null
            notifyNotices()
          },
        }

        ctx.effect(() => {
          const offInjection = ctx.slots.inject('shell.overlay', () => ctx.slots.register({
            name: 'shell.overlay', id: 'account-balance.notice', locale: NS, inject: () => ({ notices }),
          }, NoticeLayer))
          const offs = []
          if (typeof ctx.remote.$on === 'function') {
            const offExpired = ctx.remote.$on('deepseek-account/session-expired', () => { notices.show('sessionExpired') })
            const offModelSignIn = ctx.remote.$on('deepseek-account/model-sign-in-required', () => { notices.show('modelSignInRequired') })
            if (typeof offExpired === 'function') offs.push(offExpired)
            if (typeof offModelSignIn === 'function') offs.push(offModelSignIn)
          }
          return () => {
            if (typeof offInjection === 'function') offInjection()
            for (const off of offs) off()
          }
        }, 'account-balance: persistent notices')

        function syncRegistration() {
          if (!slotLive) return
          const shouldShow = modelState.signedIn && !yielding
          if (shouldShow && unregisterEntry === undefined) {
            unregisterEntry = ctx.slots.register({
              name: 'settings.launcher', priority: -1, locale: NS, inject: () => injected,
            }, BalanceAccountLauncher)
          } else if (!shouldShow && unregisterEntry !== undefined) {
            const dispose = unregisterEntry
            unregisterEntry = undefined
            dispose()
          }
        }

        ctx.effect(() => {
          const offModel = model.subscribe(syncRegistration)
          const offInjection = ctx.slots.inject('settings.launcher', () => {
            slotLive = true
            syncRegistration()
            return () => {
              slotLive = false
              if (unregisterEntry !== undefined) {
                const dispose = unregisterEntry
                unregisterEntry = undefined
                dispose()
              }
            }
          })
          return () => {
            offModel()
            if (typeof offInjection === 'function') offInjection()
            if (unregisterEntry !== undefined) {
              const dispose = unregisterEntry
              unregisterEntry = undefined
              dispose()
            }
          }
        }, 'account-balance: launcher registration')

        ctx.effect(() => {
          const offChange = ctx.on('account-ui/change', (state, reset) => { onAccountChange(state, reset) })
          const offRefresh = ctx.on('account-ui/refresh', () => {
            endYieldSoon()
            void refresh()
          })
          return () => {
            if (typeof offChange === 'function') offChange()
            if (typeof offRefresh === 'function') offRefresh()
          }
        }, 'account-balance: account updates')

        ctx.effect(() => {
          const refreshOnReturn = () => { if (document.visibilityState !== 'hidden') void refresh() }
          const onVisibility = () => { if (document.visibilityState === 'visible') void refresh() }
          window.addEventListener('focus', refreshOnReturn)
          document.addEventListener('visibilitychange', onVisibility)
          const interval = window.setInterval(() => {
            if (document.visibilityState !== 'hidden') void refresh()
          }, REFRESH_INTERVAL_MS)
          return () => {
            window.removeEventListener('focus', refreshOnReturn)
            document.removeEventListener('visibilitychange', onVisibility)
            window.clearInterval(interval)
          }
        }, 'account-balance: refresh schedule')

        ctx.effect(() => () => {
          disposed = true
          revision += 1
          if (yieldFallback !== undefined) window.clearTimeout(yieldFallback)
          if (yieldRecovery !== undefined) window.clearTimeout(yieldRecovery)
        }, 'account-balance: data lifetime')

        if (initiallySignedIn) void refresh()
      },
    }
  },
})
