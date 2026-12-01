# 书生·端砚模型

把 [书生·端砚（Intern InkStone）](https://discovery.intern-ai.org.cn/) 的科研模型网关接进
DSH，作为一个 OpenAI 兼容的模型提供商。

## 它能做什么

- 在**设置 → 端砚模型**里显示当前是否已经接好、接的是哪个提供商、有多少个模型。
- 没有接好时，给出三步引导：
  1. 打开 OpenXLab 注册页，用手机号注册账号；
  2. 打开端砚的「科研模型 → API Key」页，自己点「创建 API Key」并复制密钥；
  3. 把密钥粘回这个页面，点「验证并保存」。
- 点验证时会真的打一次网关（`GET {baseURL}/models`），确认密钥可用，并读出可用模型列表。
- 保存时把密钥写进 DSH 的凭据存储（引用名 `MODIAN_API_KEY`，只写不读回），
  并在 profile 的 `llm-pi-ai` 里补一条 `modian` 提供商记录
  （`https://discovery-api.intern-ai.org.cn/v1`，协议 `openai-completions`）。
- 已经有了提供商记录时只更新密钥，不覆盖原有的模型列表、显示名和其它字段。
- 可以随时「更换 API Key」或「清除 Key」。

## 为什么不做成全自动

端砚用 OpenXLab SSO 登录，创建密钥的接口在登录态后面。插件去读浏览器 cookie、
或者自己驱动浏览器登录，都等于替用户保管账号密码：权限大、容易失效、也容易踩平台的
条款。所以这里只做「引导 + 交接」，注册和建 key 这两步始终由用户在自己的浏览器里完成。

## 用到的接口

| 用途 | 接口 |
| --- | --- |
| 注册 | `https://sso.openxlab.org.cn/register?...` |
| 创建 API Key | `https://discovery.intern-ai.org.cn/token-plan/home?tabIndex=0` |
| OpenAI 兼容网关 | `https://discovery-api.intern-ai.org.cn/v1` |
| Anthropic 协议 | `https://discovery-api.intern-ai.org.cn`（本插件未使用） |

## 已知限制

- 平台改版、注册链接失效或者网关地址变化时，页面上的链接和地址需要跟着改。
- 「跳过验证直接保存」只在提供商记录已经存在时出现；新建提供商必须有模型列表。
- 墨点额度是平台的限时福利，额度用尽或活动结束后插件不会自动续期，也没有余额显示。
- 页面文案的切换语言要等设置面板重新打开才更新。
- 这个插件只写 `llm-pi-ai` 的 `providers.modian`，不动其它提供商，也不改默认模型。
