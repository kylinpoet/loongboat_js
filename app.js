const MODEL_LABELS = ["起手式", "入水式", "出水式"];
const sequenceEl = document.getElementById("sequence");
const heroStatus = document.getElementById("heroStatus");
const modelStatus = document.getElementById("modelStatus");
const poseLabel = document.getElementById("poseLabel");
const poseConfidence = document.getElementById("poseConfidence");
const voiceTip = document.getElementById("voiceTip");
const cycleCount = document.getElementById("cycleCount");

const startCameraButton = document.getElementById("startCamera");
const startRecognitionButton = document.getElementById("startRecognition");
const loadModelButton = document.getElementById("loadModel");
const modelUrlInput = document.getElementById("modelUrl");

const mqttUrlInput = document.getElementById("mqttUrl");
const mqttTopicInput = document.getElementById("mqttTopic");
const mqttMessageInput = document.getElementById("mqttMessage");
const connectMqttButton = document.getElementById("connectMqtt");
const mqttStatus = document.getElementById("mqttStatus");

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let model;
let webcam;
let maxPredictions = 0;
let predictionLoop;
let currentStep = 0;
let cycleTotal = 0;
let lastSpokenStep = -1;
let mqttClient;
let mqttReady = false;

const voiceLines = {
  0: "请做好起手式，准备开始。",
  1: "保持入水式，开始划龙舟动作。",
  2: "出水式完成，准备回到起手式。",
  finish: "太棒了，你完成了一次完美的动作！",
};

function updateSequenceUI() {
  Array.from(sequenceEl.children).forEach((item, index) => {
    item.classList.toggle("active", index === currentStep);
  });
}

function updateStatus(message) {
  heroStatus.textContent = `状态：${message}`;
}

function speak(text) {
  if (!window.speechSynthesis) {
    voiceTip.textContent = `语音提示：${text}`;
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  voiceTip.textContent = `语音提示：${text}`;
}

function setLabel(label, confidence) {
  poseLabel.textContent = label;
  poseConfidence.textContent = `${Math.round(confidence * 100)}%`;
}

async function setupCamera() {
  const size = 400;
  webcam = new tmPose.Webcam(size, size, true);
  await webcam.setup();
  await webcam.play();
  canvas.width = size;
  canvas.height = size;
  updateStatus("摄像头已开启");
  startRecognitionButton.disabled = !model;
}

async function loadModel() {
  const baseUrl = modelUrlInput.value.trim();
  if (!baseUrl) {
    modelStatus.textContent = "模型状态：请先填写模型 URL";
    return;
  }

  const modelUrl = baseUrl.endsWith("model.json") ? baseUrl : `${baseUrl}model.json`;
  const metadataUrl = baseUrl.endsWith("/")
    ? `${baseUrl}metadata.json`
    : `${baseUrl}/metadata.json`;

  modelStatus.textContent = "模型状态：加载中...";
  model = await tmPose.load(modelUrl, metadataUrl);
  maxPredictions = model.getTotalClasses();
  modelStatus.textContent = `模型状态：已加载 ${maxPredictions} 类`;
  startRecognitionButton.disabled = !webcam;
  updateStatus("模型已就绪");
}

function resetFlow() {
  currentStep = 0;
  lastSpokenStep = -1;
  updateSequenceUI();
  speak(voiceLines[0]);
}

function advanceStep() {
  if (currentStep < MODEL_LABELS.length - 1) {
    currentStep += 1;
    updateSequenceUI();
    speak(voiceLines[currentStep]);
  } else {
    cycleTotal += 1;
    cycleCount.textContent = cycleTotal.toString();
    speak(voiceLines.finish);
    sendMqttSignal();
    currentStep = 0;
    updateSequenceUI();
  }
}

function sendMqttSignal() {
  if (!mqttReady || !mqttClient) {
    return;
  }
  const topic = mqttTopicInput.value.trim();
  const message = mqttMessageInput.value.trim();
  if (topic && message) {
    mqttClient.publish(topic, message);
  }
}

async function predict() {
  if (!webcam || !model) {
    return;
  }
  webcam.update();
  const { pose, posenetOutput } = await model.estimatePose(webcam.canvas);
  const prediction = await model.predict(posenetOutput);
  ctx.drawImage(webcam.canvas, 0, 0);
  if (pose) {
    tmPose.drawPose(pose, ctx);
  }

  const targetLabel = MODEL_LABELS[currentStep];
  const matched = prediction.find((item) => item.className === targetLabel);
  if (matched) {
    setLabel(`${targetLabel}识别中`, matched.probability);
    if (matched.probability > 0.92) {
      if (lastSpokenStep !== currentStep) {
        lastSpokenStep = currentStep;
        advanceStep();
      }
    }
  }
}

function startRecognition() {
  if (predictionLoop) {
    return;
  }
  resetFlow();
  predictionLoop = window.setInterval(predict, 120);
  updateStatus("正在识别");
}

function connectMqtt() {
  const url = mqttUrlInput.value.trim();
  if (!url) {
    mqttStatus.textContent = "MQTT 状态：请填写 Broker 地址";
    return;
  }
  mqttStatus.textContent = "MQTT 状态：连接中...";
  mqttClient = mqtt.connect(url);
  mqttClient.on("connect", () => {
    mqttReady = true;
    mqttStatus.textContent = "MQTT 状态：已连接";
  });
  mqttClient.on("error", () => {
    mqttReady = false;
    mqttStatus.textContent = "MQTT 状态：连接失败";
  });
  mqttClient.on("close", () => {
    mqttReady = false;
    mqttStatus.textContent = "MQTT 状态：连接断开";
  });
}

startCameraButton.addEventListener("click", () => {
  setupCamera();
});

loadModelButton.addEventListener("click", () => {
  loadModel();
});

startRecognitionButton.addEventListener("click", () => {
  startRecognition();
});

connectMqttButton.addEventListener("click", () => {
  connectMqtt();
});

updateSequenceUI();
updateStatus("等待初始化");
speak(voiceLines[0]);
