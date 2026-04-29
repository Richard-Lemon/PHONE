# 电话号码自动化工具

这是一个基于 Vue 3 + Vite 的单页应用，主要用于通过 5sim.net API 自动获取电话号码、监控订单状态，并提供运行日志、订单历史、匹配结果提醒等功能。

## 技术栈

- 前端框架：Vue 3
- 构建工具：Vite
- 打包与开发服务器：Vite
- 样式：纯 CSS
- API 代理：Vite server proxy

## 项目结构

- `index.html` - 网站入口页面，挂载点为 `#app`。
- `src/main.js` - 应用入口脚本，创建并挂载 Vue 应用。
- `src/App.vue` - 主页面组件，包含参数配置、运行状态、日志、订单历史和匹配弹窗。
- `src/api.js` - 5sim.net API 服务层，封装号码购买和订单取消接口。
- `src/notification.js` - Web Audio API 声音提醒模块，用于播放成功提示音。
- `src/style.css` - 全局主题与界面样式。
- `vite.config.js` - Vite 配置，包含 Vue 插件和 API 代理设置。
- `package.json` - 项目依赖与脚本定义。

## 入口文件

- `index.html` 是页面入口，加载 `src/main.js`。
- `src/main.js` 创建 Vue 应用并挂载到 `#app`。

## 运行方式

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5173`（默认端口）即可查看应用。

## 构建与预览

```bash
npm run build
npm run preview
```

## 代理配置

`vite.config.js` 中配置了开发服务器代理：

- `/api` 代理到 `https://5sim.net`
- 目的是解决浏览器跨域问题，并在前端请求时将路径重写为目标 API 格式

示例代理配置：

```js
proxy: {
  '/api': {
    target: 'https://5sim.net',
    changeOrigin: true,
    secure: true,
    rewrite: (path) => path.replace(/^\/api/, '')
  }
}
```

## 使用说明

1. 在页面中填写国家、运营商、产品、目标电话号码和 API Token。
2. 点击“开始自动化”开始轮询并创建订单。
3. 系统会显示当前状态、尝试次数、当前获取号码和运行日志。
4. 如果匹配到目标号码，会弹出成功提示并播放提示音。
5. 点击“停止”可中断自动化，点击“清空历史”可清除本次订单记录。

## 备注

- 该项目默认使用 `5sim.net` API，因此需要有效的 Bearer Token。
- 目前项目为前端 SPA，所有核心逻辑集中在 `src/App.vue`，API 调用封装在 `src/api.js`。
- 样式采用深色主题，适合桌面/开发者使用。
