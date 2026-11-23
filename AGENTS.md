# @uilo/kit-overlay — 基础库子项目规则

> 共用规则与加载顺序：`docs/agents/AGENTS.md`；本文件只写差异与强制项，不复制通用规则。

## 差异

- 定位：命令式组件调用与浮层基础：通用挂载、四层 z-index 管理、容器管理、滚动锁、anchor、dismiss；平台无关，不包含业务 UI 组件。
- 命令：`pnpm install`、`pnpm build`、`pnpm test`、`pnpm typecheck`、`pnpm lint`、`pnpm ci`。

## 强制读取

- `docs/agents/core/架构与仓库.md`
- `docs/agents/core/代码规范.md`
- `docs/agents/core/函数拆分规范.md`
- `docs/agents/testing/测试框架.md`

## 强制红线

- 只消费 `--uilo-*` token（tokens 仓本身是唯一定义源）。
- 不依赖任何组件子库；`@uilo/kit-overlay` 只依赖 `@uilo/kit-config`（如需）。
- 测试只放 `tests/`；不得修改生成文件。
- 中文是唯一源；README 由 `pnpm docs:gen` 生成（如脚本支持）或手写后不再改动格式。
