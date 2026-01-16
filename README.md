# 龙舟姿态识别实践项目

这是一个面向中学生的前端实践项目，使用 **TensorFlow.js** 与 **Teachable Machine Pose**
完成龙舟划水动作识别，并通过 **MQTT** 向物联网终端发送划水指令。

## 功能亮点

- 预置「起手式 / 入水式 / 出水式」动作流程与语音提示。
- 模块化卡片式界面，便于课堂讲解和分组实验。
- 支持自定义模型 URL 与 MQTT 连接参数。

## 如何训练姿态模型（Teachable Machine）

1. 打开 [Teachable Machine](https://teachablemachine.withgoogle.com/)，选择 **Pose Project**。
2. 新建 3 个类别：`起手式`、`入水式`、`出水式`。
3. 每个动作采集 20-30 张样本（建议光线充足、背景简洁）。
4. 点击 **Train Model** 完成训练。
5. 点击 **Export Model → Upload**，复制生成的模型 URL。
6. 将模型 URL 填入网页的「模型 URL」输入框，点击 **加载模型**。

## 使用说明

1. 直接用浏览器打开 `index.html`（建议使用 Chrome）。
2. 点击 **开启摄像头**。
3. 输入模型 URL 并点击 **加载模型**。
4. 点击 **开始识别**，按照语音提示完成动作流程。
5. 如需联动 MQTT，填入 Broker 地址后点击 **连接 MQTT**。

## MQTT 说明

- 一个动作周期完成后，系统将向指定 topic 发布一次消息。
- 建议使用支持 WebSocket 的 MQTT Broker，如 EMQX 或 Mosquitto。

## 目录结构

- `index.html`：页面入口
- `styles.css`：样式表
- `app.js`：识别逻辑与 MQTT 发送

祝你玩得开心，划出最有力量的一桨！
