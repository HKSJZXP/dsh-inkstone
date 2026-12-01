/**
 * Browser half of the Intern InkStone (书生·端砚) setup bundle.
 *
 * The page is a settings section. It never talks to the InkStone web session:
 * the user registers and creates the API key by hand in a normal browser tab,
 * then pastes the key here. This module only stores that key as the
 * `MODIAN_API_KEY` credential, probes the documented OpenAI-compatible gateway
 * through the host, and materialises the `modian` provider row when the profile
 * has none.
 */
window.__ModuleLoader__.load({
  id: 'dsh-modian',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    /** Client locale namespace and the owning settings namespace. */
    const NS = 'inkstone'
    const SETTINGS_NS = 'llm-pi-ai'

    /** The provider row this page owns, and the credential it resolves through. */
    const PROVIDER_ID = 'modian'
    const KEY_REF = 'MODIAN_API_KEY'

    /** Documented endpoints of the platform (see the API Key page of the plan). */
    const BASE_URL = 'https://discovery-api.intern-ai.org.cn/v1'
    const WIRE_API = 'openai-completions'
    const REGISTER_URL = 'https://sso.openxlab.org.cn/register?redirect=https%3A%2F%2Fdiscovery.intern-ai.org.cn%2Ftoken-plan%2Fhome%3FtabIndex%3D1&clientId=dagw07mkg1bazlxzoy31&source=discovery&lang=zh-CN'
    const KEY_PAGE_URL = 'https://discovery.intern-ai.org.cn/token-plan/home?tabIndex=0'

    const zh = {
      nav: '端砚模型',
      title: '书生·端砚（Intern InkStone）',
      intro: '上海人工智能实验室的科研模型网关，接口兼容 OpenAI。注册账号并自建 API Key 后，模型就会出现在「设置 → 模型」里。',
      statusConfigured: '已连接',
      statusMissing: '尚未配置 API Key',
      statusLoading: '正在读取配置…',
      statusBroken: '无法读取模型设置',
      modelCount: '已配置模型',
      modelUnit: '个',
      providerLabel: '提供方',
      endpointLabel: '接口地址',
      keyRefLabel: '密钥引用',
      registerTitle: '注册账号',
      registerHint: '用手机号注册 OpenXLab 账号。注册完成后登录，浏览器会回到端砚的模型页面。',
      registerAction: '打开注册页',
      keyPageTitle: '创建 API Key',
      keyPageHint: '在「科研模型 → API Key」里点「创建 API Key」，把生成的那串 sk- 开头的密钥复制下来。它只显示一次。',
      keyPageAction: '打开密钥管理页',
      pasteTitle: '粘贴并验证',
      pasteHint: '粘贴密钥后点验证。验证会真的调用一次网关，确认密钥可用、并读出可用模型。',
      pastePlaceholder: 'sk-...',
      verify: '验证并保存',
      verifying: '正在验证…',
      saved: '已保存，模型列表会在下一个请求里生效。',
      savedNoProbe: '密钥已保存，但这次没能探测到模型列表，可以稍后在「设置 → 模型」里补上。',
      keyRequired: '请先粘贴 API Key。',
      probeFailed: '验证失败',
      noModels: '网关没有返回任何模型，可能是密钥无效或额度已用尽。',
      readOnly: '密钥已保存。这个 profile 不接受设置写入，提供方需要手动添加。',
      saveFailed: '保存失败',
      notice: '墨点额度目前是限时福利（页面写着 50 倍优惠），活动结束或额度用尽后，需要按平台规则处理。',
      changeKey: '更换 API Key',
      cancel: '取消',
      disconnect: '清除 Key',
      disconnected: '已清除本地保存的 Key。',
      skipProbe: '跳过验证直接保存',
      skipProbeHint: '只在提供方已经存在时可用。',
      skipUnavailable: '还没有探测到模型，先确认密钥可用。',
      openExternal: '（在新标签页打开）',
    }

    const en = {
      nav: 'InkStone models',
      title: 'Intern InkStone',
      intro: 'A research-model gateway from Shanghai AI Lab with an OpenAI-compatible API. Register an account, create an API key, and its models appear under Settings → Models.',
      statusConfigured: 'Connected',
      statusMissing: 'No API key yet',
      statusLoading: 'Reading configuration…',
      statusBroken: 'Cannot read model settings',
      modelCount: 'Configured models',
      modelUnit: '',
      providerLabel: 'Provider',
      endpointLabel: 'Endpoint',
      keyRefLabel: 'Credential',
      registerTitle: 'Register',
      registerHint: 'Register an OpenXLab account with your phone number. After signing in, the browser returns to the InkStone model page.',
      registerAction: 'Open the register page',
      keyPageTitle: 'Create an API key',
      keyPageHint: 'Under Research models → API key, choose Create API key, then copy the sk-… secret. It is shown once.',
      keyPageAction: 'Open the key page',
      pasteTitle: 'Paste and verify',
      pasteHint: 'Pasting and verifying makes one real request to the gateway, proving the key works and listing its models.',
      pastePlaceholder: 'sk-...',
      verify: 'Verify and save',
      verifying: 'Verifying…',
      saved: 'Saved. The model list takes effect on the next request.',
      savedNoProbe: 'The key is saved, but no model list was discovered; add models under Settings → Models later.',
      keyRequired: 'Paste an API key first.',
      probeFailed: 'Verification failed',
      noModels: 'The gateway returned no models; the key may be invalid or out of quota.',
      readOnly: 'The key is saved. This profile refuses settings writes, so add the provider by hand.',
      saveFailed: 'Save failed',
      notice: 'Ink dots (the token quota) are a limited-time promotion. When it ends or runs out, follow the platform rules.',
      changeKey: 'Change API key',
      cancel: 'Cancel',
      disconnect: 'Remove key',
      disconnected: 'The locally stored key was removed.',
      skipProbe: 'Save without verifying',
      skipProbeHint: 'Only available when the provider already exists.',
      skipUnavailable: 'Discover the models first so the key is known to work.',
      openExternal: '(opens in a new tab)',
    }

    const CSS = `
.ik-section { display: flex; flex-direction: column; gap: 14px; max-width: 720px; color: var(--dsw-alias-label-primary); }
.ik-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
.ik-intro { margin: 0; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-tertiary); }
.ik-card { display: flex; flex-direction: column; gap: 14px; padding: 16px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg, 12px); background: var(--dsw-alias-bg-layer-1); }
.ik-status { display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 20px; }
.ik-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.ik-dotOk { background: var(--dsw-alias-state-success-primary); }
.ik-dotIdle { background: var(--dsw-alias-state-idle-primary); }
.ik-dotWarn { background: var(--dsw-alias-state-warn-primary); }
.ik-step { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; gap: 10px; align-items: start; }
.ik-stepNum { width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-variant-numeric: tabular-nums; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.ik-stepBody { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ik-stepTitle { font-size: 13px; line-height: 20px; font-weight: 500; }
.ik-stepHint { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.ik-row { display: flex; gap: 8px; align-items: center; min-width: 0; }
.ik-input { box-sizing: border-box; width: 100%; min-width: 0; height: 34px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md, 8px); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; }
.ik-input:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary)); }
.ik-button { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 32px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md, 8px); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; white-space: nowrap; text-decoration: none; cursor: pointer; }
.ik-button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.ik-button:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary)); }
.ik-button:disabled { opacity: 0.4; cursor: default; }
.ik-primary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); border-color: transparent; }
.ik-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.ik-linkButton { border: none; background: none; padding: 0; height: auto; font-size: 12px; line-height: 18px; color: var(--dsw-alias-brand-primary); text-decoration: none; cursor: pointer; }
.ik-linkButton:hover:not(:disabled) { text-decoration: underline; background: none; }
.ik-message { margin: 0; font-size: 12px; line-height: 18px; }
.ik-error { color: var(--dsw-alias-state-error-primary); }
.ik-success { color: var(--dsw-alias-state-success-primary); }
.ik-muted { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; margin: 0; }
.ik-kv { display: flex; justify-content: space-between; gap: 12px; font-size: 12px; line-height: 18px; }
.ik-kvKey { color: var(--dsw-alias-label-tertiary); }
.ik-kvValue { color: var(--dsw-alias-label-primary); text-align: right; overflow-wrap: anywhere; }
.ik-actions { display: flex; gap: 8px; flex-wrap: wrap; }
`

    /** Map one discovered model onto the pi-ai provider row's model entry. */
    function modelEntry(model) {
      const entry = { id: model.id }
      if (typeof model.name === 'string' && model.name.length > 0) entry.name = model.name
      if (Number.isInteger(model.contextWindow) && model.contextWindow > 0) entry.contextWindow = model.contextWindow
      if (Number.isInteger(model.maxTokens) && model.maxTokens > 0) entry.maxTokens = model.maxTokens
      if (Array.isArray(model.inputModalities) && model.inputModalities.length > 0) entry.input = model.inputModalities.slice()
      return entry
    }

    /** The settings namespace view that owns the provider rows, when the profile has one. */
    async function namespaceOf(ctx) {
      const described = await ctx.remote.settings.describe()
      if (!described.ok) return { ok: false, message: described.error.message }
      const view = described.value
      const namespace = (view.namespaces || []).find(entry => entry.ns === SETTINGS_NS)
      return { ok: true, writable: view.writable === true, namespace }
    }

    /** Everything the section renders about the current binding. */
    async function readStatus(ctx) {
      let settings
      try {
        settings = await namespaceOf(ctx)
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
      if (!settings.ok) return { ok: false, error: settings.message }
      const namespace = settings.namespace
      const providers = namespace && namespace.value && typeof namespace.value.providers === 'object' && namespace.value.providers !== null
        ? namespace.value.providers
        : {}
      const provider = providers[PROVIDER_ID]
      let credential = null
      try {
        const described = await ctx.remote.credentials.describe([KEY_REF])
        if (described.ok) credential = described.value[KEY_REF] || null
      } catch {
        credential = null
      }
      return {
        ok: true,
        writable: settings.writable,
        configured: Boolean(credential && credential.configured === true),
        masked: credential && typeof credential.masked === 'string' ? credential.masked : undefined,
        hasProvider: provider !== undefined && provider !== null,
        modelCount: provider && Array.isArray(provider.models) ? provider.models.length : 0,
        endpoint: provider && typeof provider.baseURL === 'string' ? provider.baseURL : BASE_URL,
      }
    }

    /**
     * Store the key, then materialise the provider row when it is absent. The
     * probe is skipped only when the caller asked for it and a row already
     * exists, because a new row without models would be useless.
     */
    async function connect(ctx, rawKey, options) {
      const key = String(rawKey === undefined || rawKey === null ? '' : rawKey).trim()
      const skipProbe = options !== undefined && options.skipProbe === true
      if (key.length === 0) return { ok: false, code: 'keyRequired' }

      let models = []
      if (!skipProbe) {
        const probe = await ctx.remote.llm.discoverModels(SETTINGS_NS, { baseURL: BASE_URL, api: WIRE_API, apiKey: key })
        if (!probe.ok) return { ok: false, code: 'probeFailed', message: probe.error.message }
        models = Array.isArray(probe.value) ? probe.value : []
        if (models.length === 0) return { ok: false, code: 'noModels' }
      }

      const stored = await ctx.remote.credentials.set(KEY_REF, key)
      if (!stored.ok) return { ok: false, code: 'saveFailed', message: stored.error.message }

      let settings
      try {
        settings = await namespaceOf(ctx)
      } catch {
        return { ok: true, models: models.length, probed: !skipProbe }
      }
      if (!settings.ok) return { ok: true, models: models.length, probed: !skipProbe, warning: 'readOnly' }
      if (!settings.writable) return { ok: true, models: models.length, probed: !skipProbe, warning: 'readOnly' }

      const namespace = settings.namespace
      const providers = namespace && namespace.value && typeof namespace.value.providers === 'object' && namespace.value.providers !== null
        ? namespace.value.providers
        : {}
      const existing = providers[PROVIDER_ID]
      const ops = []
      if (existing === undefined || existing === null) {
        if (skipProbe) return { ok: true, models: 0, probed: false, warning: 'readOnly' }
        ops.push({
          op: 'set',
          path: ['providers', PROVIDER_ID],
          value: {
            displayName: '端砚 InkStone',
            apiKeyEnv: KEY_REF,
            api: WIRE_API,
            baseURL: BASE_URL,
            models: models.map(modelEntry),
          },
        })
      } else if (!existing.apiKeyEnv) {
        ops.push({ op: 'set', path: ['providers', PROVIDER_ID, 'apiKeyEnv'], value: KEY_REF })
      }
      if (ops.length > 0) {
        const written = await ctx.remote.settings.mutate(
          SETTINGS_NS,
          ops,
          namespace && typeof namespace.revision === 'number' ? namespace.revision : undefined,
        )
        if (!written.ok) return { ok: false, code: 'saveFailed', message: written.error.message }
      }
      return { ok: true, models: models.length, probed: !skipProbe }
    }

    /** Drop the stored key; the provider row stays so its models survive a re-key. */
    async function disconnect(ctx) {
      const result = await ctx.remote.credentials.unset(KEY_REF)
      return result.ok ? { ok: true } : { ok: false, code: 'saveFailed', message: result.error.message }
    }

    /** One labelled key/value line. */
    function kv(key, value) {
      return h('div', { className: 'ik-kv' }, h('span', { className: 'ik-kvKey' }, key), h('span', { className: 'ik-kvValue' }, value))
    }

    function InkStoneSection(props) {
      const t = props.t
      const ops = props.ops
      const [status, setStatus] = useState(null)
      const [draft, setDraft] = useState('')
      const [busy, setBusy] = useState(false)
      const [message, setMessage] = useState(null)
      const [editing, setEditing] = useState(false)
      const [probeKnown, setProbeKnown] = useState(false)
      const alive = useRef(true)

      useEffect(() => {
        alive.current = true
        return () => { alive.current = false }
      }, [])

      const refresh = useCallback(async () => {
        const next = await ops.status()
        if (alive.current) setStatus(next)
      }, [ops])

      useEffect(() => { void refresh() }, [refresh])

      const submit = useCallback(async (skipProbe) => {
        setBusy(true)
        setMessage(null)
        try {
          const result = await ops.connect(draft, { skipProbe })
          if (result.ok) {
            setMessage({ tone: 'success', text: result.warning === 'readOnly' ? t('readOnly') : (result.probed ? t('saved') : t('savedNoProbe')) })
            setDraft('')
            setEditing(false)
            setProbeKnown(result.probed === true)
            await refresh()
          } else if (result.code === 'keyRequired') {
            setMessage({ tone: 'error', text: t('keyRequired') })
          } else if (result.code === 'probeFailed') {
            setMessage({ tone: 'error', text: t('probeFailed') + '：' + result.message })
          } else if (result.code === 'noModels') {
            setMessage({ tone: 'error', text: t('noModels') })
          } else {
            setMessage({ tone: 'error', text: (result.message ? t('saveFailed') + '：' + result.message : t('saveFailed')) })
          }
        } finally {
          if (alive.current) setBusy(false)
        }
      }, [draft, ops, refresh, t])

      const removeKey = useCallback(async () => {
        setBusy(true)
        setMessage(null)
        try {
          const result = await ops.disconnect()
          if (result.ok) {
            setMessage({ tone: 'success', text: t('disconnected') })
            setProbeKnown(false)
            await refresh()
          } else {
            setMessage({ tone: 'error', text: t('saveFailed') + '：' + String(result.message) })
          }
        } finally {
          if (alive.current) setBusy(false)
        }
      }, [ops, refresh, t])

      const loading = status === null
      const broken = status !== null && status.ok !== true
      const configured = status !== null && status.ok === true && status.configured
      const hasProvider = status !== null && status.ok === true && status.hasProvider
      const modelCount = status !== null && status.ok === true ? status.modelCount : 0
      const dotClass = broken
        ? 'ik-dot ik-dotWarn'
        : (configured ? 'ik-dot ik-dotOk' : 'ik-dot ik-dotIdle')
      const statusText = loading
        ? t('statusLoading')
        : (broken ? t('statusBroken') : (configured ? t('statusConfigured') : t('statusMissing')))

      const steps = []

      steps.push(h('div', { className: 'ik-step', key: 'register' },
        h('span', { className: 'ik-stepNum' }, '1'),
        h('div', { className: 'ik-stepBody' },
          h('span', { className: 'ik-stepTitle' }, t('registerTitle')),
          h('span', { className: 'ik-stepHint' }, t('registerHint'))),
        h('a', { className: 'ik-button', href: REGISTER_URL, target: '_blank', rel: 'noreferrer noopener' }, t('registerAction'))))

      steps.push(h('div', { className: 'ik-step', key: 'key' },
        h('span', { className: 'ik-stepNum' }, '2'),
        h('div', { className: 'ik-stepBody' },
          h('span', { className: 'ik-stepTitle' }, t('keyPageTitle')),
          h('span', { className: 'ik-stepHint' }, t('keyPageHint'))),
        h('a', { className: 'ik-button', href: KEY_PAGE_URL, target: '_blank', rel: 'noreferrer noopener' }, t('keyPageAction'))))

      steps.push(h('div', { className: 'ik-step', key: 'paste' },
        h('span', { className: 'ik-stepNum' }, '3'),
        h('div', { className: 'ik-stepBody' },
          h('span', { className: 'ik-stepTitle' }, t('pasteTitle')),
          h('span', { className: 'ik-stepHint' }, t('pasteHint')),
          h('div', { className: 'ik-row', style: { marginTop: '6px' } },
            h('input', {
              className: 'ik-input',
              type: 'password',
              value: draft,
              placeholder: t('pastePlaceholder'),
              spellCheck: false,
              autoComplete: 'off',
              'aria-label': t('pasteTitle'),
              onChange: event => { setDraft(event.target.value) },
              onKeyDown: event => { if (event.key === 'Enter' && !busy) void submit(false) },
            }),
            h('button', {
              className: 'ik-button ik-primary',
              type: 'button',
              disabled: busy,
              onClick: () => { void submit(false) },
            }, busy ? t('verifying') : t('verify'))),
          probeKnown && !hasProvider
            ? h('p', { className: 'ik-muted' }, t('skipUnavailable'))
            : null)))

      return h('div', { className: 'ik-section' },
        h('style', null, CSS),
        h('h2', { className: 'ik-title' }, t('title')),
        h('p', { className: 'ik-intro' }, t('intro')),
        h('div', { className: 'ik-card' },
          h('div', { className: 'ik-status' },
            h('span', { className: dotClass }),
            h('span', null, statusText)),
          configured
            ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
              kv(t('providerLabel'), PROVIDER_ID),
              kv(t('modelCount'), String(modelCount) + (t('modelUnit') === '' ? '' : ' ' + t('modelUnit'))),
              kv(t('endpointLabel'), status.endpoint),
              kv(t('keyRefLabel'), KEY_REF + (status.masked ? '  ' + status.masked : '')))
            : null,
          message === null
            ? null
            : h('p', { className: 'ik-message ' + (message.tone === 'error' ? 'ik-error' : 'ik-success') }, message.text),
          configured && !editing
            ? h('div', { className: 'ik-actions' },
              h('button', {
                className: 'ik-button',
                type: 'button',
                disabled: busy,
                onClick: () => { setEditing(true); setMessage(null) },
              }, t('changeKey')),
              h('button', {
                className: 'ik-button',
                type: 'button',
                disabled: busy,
                onClick: () => { void removeKey() },
              }, t('disconnect')),
              busy ? h('span', { className: 'ik-muted' }, t('verifying')) : null)
            : null),
        (configured && !editing) ? null : h('div', { className: 'ik-card' },
          configured
            ? h('div', { className: 'ik-actions' },
              h('button', {
                className: 'ik-button',
                type: 'button',
                disabled: busy,
                onClick: () => { setEditing(false); setDraft(''); setMessage(null) },
              }, t('cancel')))
            : null,
          steps[0],
          steps[1],
          steps[2],
          hasProvider && !probeKnown
            ? h('div', { className: 'ik-actions' },
              h('button', {
                className: 'ik-button ik-linkButton',
                type: 'button',
                disabled: busy || draft.trim().length === 0,
                onClick: () => { void submit(true) },
              }, t('skipProbe')))
            : null),
        h('p', { className: 'ik-muted' }, t('notice')))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.credentials', 'remote.settings', 'remote.llm'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'inkstone: copy dictionaries')
        const t = ctx.locale.bind(NS)
        const ops = {
          status: () => readStatus(ctx),
          connect: (key, options) => connect(ctx, key, options),
          disconnect: () => disconnect(ctx),
        }
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'inkstone',
          order: 32,
          label: () => t('nav'),
          inject: () => ({ t, ops }),
        }, InkStoneSection))
      },
    }
  },
})
