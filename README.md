# dsh-modian

把 [书生·端砚（Intern InkStone）](https://discovery.intern-ai.org.cn/) 的 OpenAI 兼容网关接进
[DeepSeek Harness](https://deepseek.ai/)，作为一个模型提供商。

> **AI 生成声明**：本项目初版由 AI 编程助手（DeepSeek Harness / DeepSeek-V4）生成，作者做了人工审查，
> 并在一台 Linux 的 DSH web 和一个 Wine 里的 Windows 桌面版上实际跑通。代码按 MIT 协议「原样」提供，
> 使用前请自行评估风险；平台接口变化时可能失效。

## 能干什么

在**设置 → 端砚模型**里粘贴 API Key，验证通过后自动：

- 把 Key 存进 DSH 的凭据存储（引用名 `MODIAN_API_KEY`，只写不读回）；
- 在 profile 的 `llm-pi-ai` 里补一条 `modian` 提供商
  （`https://discovery-api.intern-ai.org.cn/v1`，协议 `openai-completions`），
  模型列表来自网关真实的 `/v1/models` 返回。

已经有 `modian` 提供商时只更新 Key，不覆盖原有的模型列表、显示名和其它字段。

## 安装

需要 DSH 0.2.x。三种方式任选一种，装完**重启 DSH**。

```bash
# GitHub
dsh plugin --profile web add github:HKSJZXP/dsh-inkstone

# npm（如果已发布）
dsh plugin --profile web add dsh-modian

# 本地目录
dsh plugin --profile web add link:/path/to/dsh-inkstone
```

装完在「设置」里应该多出「端砚模型」分区。没有的话，检查 profile 的
`package.json` 里 `dsh.profile.bundles` 有没有 `dsh-modian`。

### Windows 桌面版

桌面版自带 CLI：

```powershell
& "$env:LOCALAPPDATA\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd" `
  plugin --profile desktop add github:HKSJZXP/dsh-inkstone
```

装之前先完全退出桌面版，装完再打开。

## 使用

1. 点「打开注册页」，用手机号注册 OpenXLab 账号；
2. 点「打开密钥管理页」，创建 API Key，复制 `sk-` 开头的那串（只显示一次）；
3. 粘贴回插件页面，点「验证并保存」——它会真的请求一次
   `GET {baseURL}/models`，确认 Key 可用并读出模型列表；
4. 去「设置 → 模型」选择端砚的模型。

## 它改什么

| 位置 | 内容 |
| --- | --- |
| 凭据存储 | `MODIAN_API_KEY` |
| profile 的 `llm-pi-ai` | `providers.modian`（api / baseURL / models / apiKeyEnv） |

不动其它提供商，也不改默认模型。

## 已知限制

- **免费额度是平台的限时活动**（页面上写着 50 倍优惠），额度用尽或活动结束后插件不会自动续期，也不显示余额。
- profile 里没有 `llm-pi-ai` 这个配置项时，只能存 Key，无法写入提供商，页面会提示只读。
- 探测回填的模型名等于模型 id（网关不提供显示名）；探测接口不返回输入模态，所以新建的模型条目默认按纯文本登记。
- 注册和创建 Key 必须由用户本人在浏览器里完成：插件不碰账号密码，也不读浏览器 cookie。

## 卸载

```bash
dsh plugin --profile web remove dsh-modian
```

再删掉 profile 里的 `providers.modian` 和凭据 `MODIAN_API_KEY` 即可。

## 结构

- `index.js`：Host 半边，不注册任何东西；
- `client.js`：设置页、凭据写入、模型探测，全部通过 `remote.credentials` / `remote.settings` / `remote.llm` 完成；
- `cordis.patch.yml`：bundle 补丁，往 profile 里插入一个插件条目；
- `docs/DETAIL.md`：平台接口和设计取舍。

## License

MIT
