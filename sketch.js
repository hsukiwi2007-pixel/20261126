let bgImg;
let bgX = 0; // 背景水平偏移量

// 角色 1 素材與狀態
let char1WalkImg;
let char1StopImg;
let char1X;
let char1Y;
let char1Facing = 1; // 1: 朝右, -1: 朝左
let isChar1Moving = false;
let char1WalkFrame = 0;
let char1StopFrame = 0;

// 角色 1 走路精靈圖規格（9 張，1246 x 198）
const CHAR1_WALK_FRAMES = 9;
const CHAR1_WALK_TOTAL_W = 1246;
const CHAR1_WALK_H = 198;

// 角色 1 站立精靈圖規格（1/stop/stop.png，10 張）
const CHAR1_STOP_FRAMES = 10;
const CHAR1_STOP_H = 198;

// 角色 2 素材與狀態
let char2StopImg;
let char2ActionImg;
let char2WorldX;
let char2Y;
let char2Facing = 1; // 1: 預設朝右, -1: 水平翻轉朝左

let stopFrameIndex = 0;
let actionFrameIndex = 0;

// 角色 2 精靈圖規格
const STOP_FRAMES = 8;
const STOP_TOTAL_W = 699;
const STOP_H = 190;

const ACTION_FRAMES = 12;
const ACTION_TOTAL_W = 1813;
const ACTION_H = 169;

// 移動速度、接近判定距離、動畫速度與角色縮放倍率
const MOVE_SPEED = 7;
const TRIGGER_DISTANCE = 240;
const ANIM_INTERVAL = 6;
const CHAR1_SCALE = 1.4;
const CHAR2_SCALE = 1.4;

let animTimer = 0;

// ===== 數學選擇題與特效狀態 =====
let isNearChar2 = false;
let wasNearChar2 = false;
let quizData = null;
let optionButtons = [];
let quizAnswered = false;
let feedbackText = '';

// 特效控制（煙火 / 閃電，持續 3 秒 = 3000 毫秒）
let effectType = 'none'; // 'none' | 'fireworks' | 'lightning'
let effectEndTime = 0;
let fireworkParticles = [];
let fireworkBurstTimer = 0;

function preload() {
  bgImg = loadImage('bg/3.png');

  char1WalkImg = loadImage('1/walk/walk.png');
  char1StopImg = loadImage(
    '1/stop/stop.png',
    function () {},
    function () {
      char1StopImg = null;
    }
  );

  char2StopImg = loadImage('2/stop/stop.png');
  char2ActionImg = loadImage('2/action/action.png');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  syncLayout();
}

function syncLayout() {
  char1X = width * 0.5;
  char1Y = height * 0.72;
  char2Y = height * 0.72;

  const scaledBgW = getScaledBgWidth();
  char2WorldX = -scaledBgW * 0.5;

  if (isNearChar2 && quizData) {
    updateOptionButtonBounds();
  }
}

function getScaledBgWidth() {
  if (!bgImg || !bgImg.width || !bgImg.height) {
    return width;
  }
  return bgImg.width * (height / bgImg.height);
}

function draw() {
  background(30);

  const scaledBgW = getScaledBgWidth();
  handleMovement(scaledBgW);
  drawBackgrounds(scaledBgW);
  updateSpriteFrames();

  const char2ScreenX = char2WorldX + bgX;
  const distance = abs(char1X - char2ScreenX);
  isNearChar2 = distance < TRIGGER_DISTANCE;

  // 剛接近角色 2 時產生一題新的數學加法選擇題；遠離時重置題目狀態
  if (isNearChar2 && !wasNearChar2) {
    generateAdditionQuiz();
  } else if (!isNearChar2 && wasNearChar2) {
    quizData = null;
    optionButtons = [];
    quizAnswered = false;
    feedbackText = '';
  }
  wasNearChar2 = isNearChar2;

  // 角色 1 在角色 2 左邊時，角色 2 水平轉向面向角色 1
  char2Facing = char1X < char2ScreenX ? -1 : 1;

  drawCharacter2(char2ScreenX, char2Y, isNearChar2, char2Facing);
  drawCharacter1(char1X, char1Y, char1Facing, isChar1Moving);

  // 若接近角色 2，在畫布上方顯示黃色問答方框
  if (isNearChar2 && quizData) {
    drawQuizBox();
  }

  // 繪製三秒煙火或閃電特效
  updateAndDrawEffects();
}

function handleMovement(scaledBgW) {
  isChar1Moving = false;

  if (keyIsDown(LEFT_ARROW)) {
    bgX += MOVE_SPEED;
    char1Facing = -1;
    isChar1Moving = true;
  } else if (keyIsDown(RIGHT_ARROW)) {
    bgX -= MOVE_SPEED;
    char1Facing = 1;
    isChar1Moving = true;
  }

  const limit = scaledBgW + width * 0.6;
  bgX = constrain(bgX, -limit, limit);
}

function drawBackgrounds(scaledBgW) {
  if (!bgImg || !bgImg.width || !bgImg.height) return;

  push();
  imageMode(CORNER);
  image(bgImg, bgX - scaledBgW, 0, scaledBgW, height);
  image(bgImg, bgX, 0, scaledBgW, height);
  image(bgImg, bgX + scaledBgW, 0, scaledBgW, height);
  pop();
}

function updateSpriteFrames() {
  animTimer++;
  if (animTimer >= ANIM_INTERVAL) {
    animTimer = 0;

    stopFrameIndex = (stopFrameIndex + 1) % STOP_FRAMES;
    actionFrameIndex = (actionFrameIndex + 1) % ACTION_FRAMES;

    if (isChar1Moving) {
      char1WalkFrame = (char1WalkFrame + 1) % CHAR1_WALK_FRAMES;
    } else {
      char1WalkFrame = 0;
      char1StopFrame = (char1StopFrame + 1) % CHAR1_STOP_FRAMES;
    }
  }
}

function drawSpriteFrame(img, frameIndex, totalFrames, totalW, frameH, scaleRatio) {
  if (!img || !img.width || !img.height) return;

  const actualTotalW = totalW || img.width;
  const actualH = frameH || img.height;

  const sx = Math.round((frameIndex * actualTotalW) / totalFrames);
  const nextSx = Math.round(((frameIndex + 1) * actualTotalW) / totalFrames);
  const sWidth = nextSx - sx;

  const drawW = sWidth * scaleRatio;
  const drawH = actualH * scaleRatio;

  image(img, 0, 0, drawW, drawH, sx, 0, sWidth, actualH);
}

function drawCharacter1(x, y, facing, moving) {
  push();
  imageMode(CENTER);
  translate(x, y);
  scale(facing, 1);

  if (moving) {
    drawSpriteFrame(
      char1WalkImg,
      char1WalkFrame,
      CHAR1_WALK_FRAMES,
      CHAR1_WALK_TOTAL_W,
      CHAR1_WALK_H,
      CHAR1_SCALE
    );
  } else if (char1StopImg && char1StopImg.width > 0) {
    drawSpriteFrame(
      char1StopImg,
      char1StopFrame,
      CHAR1_STOP_FRAMES,
      char1StopImg.width,
      CHAR1_STOP_H,
      CHAR1_SCALE
    );
  } else {
    drawSpriteFrame(
      char1WalkImg,
      0,
      CHAR1_WALK_FRAMES,
      CHAR1_WALK_TOTAL_W,
      CHAR1_WALK_H,
      CHAR1_SCALE
    );
  }

  pop();
}

function drawCharacter2(x, y, isNear, facing) {
  const img = isNear ? char2ActionImg : char2StopImg;
  if (!img || !img.width || !img.height) return;

  const totalFrames = isNear ? ACTION_FRAMES : STOP_FRAMES;
  const totalW = isNear ? ACTION_TOTAL_W : STOP_TOTAL_W;
  const frameH = isNear ? ACTION_H : STOP_H;
  const frameIndex = isNear ? actionFrameIndex : stopFrameIndex;

  push();
  imageMode(CENTER);
  translate(x, y);
  scale(facing, 1);
  drawSpriteFrame(img, frameIndex, totalFrames, totalW, frameH, CHAR2_SCALE);
  pop();
}

// ===== 數學加法選擇題產生與繪製 =====
function generateAdditionQuiz() {
  const a = floor(random(10, 50));
  const b = floor(random(10, 50));
  const answer = a + b;

  const choicesSet = new Set([answer]);
  while (choicesSet.size < 4) {
    const offset = random([-10, -5, -3, -2, -1, 1, 2, 3, 5, 10]);
    const wrong = answer + offset;
    if (wrong > 0) {
      choicesSet.add(wrong);
    }
  }

  const choices = shuffle(Array.from(choicesSet));

  quizData = {
    question: a + ' + ' + b + ' = ?',
    answer: answer,
    choices: choices
  };

  quizAnswered = false;
  feedbackText = '';
  updateOptionButtonBounds();
}

function getQuizBoxRect() {
  const boxW = width / 3;
  const boxH = height / 2;
  const boxX = (width - boxW) / 2;
  const boxY = 12;
  return { x: boxX, y: boxY, w: boxW, h: boxH };
}

function updateOptionButtonBounds() {
  if (!quizData) return;
  const box = getQuizBoxRect();
  const labels = ['A', 'B', 'C', 'D'];

  const padX = box.w * 0.08;
  const gapX = box.w * 0.06;
  const gapY = box.h * 0.06;

  const btnW = (box.w - padX * 2 - gapX) / 2;
  const btnH = box.h * 0.17;
  const startY = box.y + box.h * 0.44;

  optionButtons = [];
  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = floor(i / 2);
    const bx = box.x + padX + col * (btnW + gapX);
    const by = startY + row * (btnH + gapY);

    optionButtons.push({
      x: bx,
      y: by,
      w: btnW,
      h: btnH,
      label: labels[i],
      value: quizData.choices[i]
    });
  }
}

function drawQuizBox() {
  const box = getQuizBoxRect();

  push();
  // 黃色方框（透明度 90 / 255）
  fill(255, 230, 0, 90);
  stroke(255, 200, 0, 200);
  strokeWeight(3);
  rectMode(CORNER);
  rect(box.x, box.y, box.w, box.h, 16);

  // 題目標題與算式
  noStroke();
  fill(20);
  textAlign(CENTER, CENTER);

  textSize(max(16, box.h * 0.075));
  text('數學加法挑戰', box.x + box.w / 2, box.y + box.h * 0.13);

  textSize(max(24, box.h * 0.14));
  textStyle(BOLD);
  text(quizData.question, box.x + box.w / 2, box.y + box.h * 0.28);
  textStyle(NORMAL);

  // 四個選項按鈕
  for (let i = 0; i < optionButtons.length; i++) {
    const btn = optionButtons[i];
    const isHover =
      mouseX >= btn.x &&
      mouseX <= btn.x + btn.w &&
      mouseY >= btn.y &&
      mouseY <= btn.y + btn.h;

    if (quizAnswered && btn.value === quizData.answer) {
      fill(80, 210, 110, 230);
    } else if (isHover && !quizAnswered) {
      fill(255, 255, 255, 245);
    } else {
      fill(255, 255, 255, 205);
    }

    stroke(60);
    strokeWeight(2);
    rect(btn.x, btn.y, btn.w, btn.h, 10);

    noStroke();
    fill(20);
    textSize(max(16, btn.h * 0.42));
    text(btn.label + '. ' + btn.value, btn.x + btn.w / 2, btn.y + btn.h / 2);
  }

  // 作答回饋文字
  if (feedbackText !== '') {
    textSize(max(16, box.h * 0.075));
    textStyle(BOLD);
    if (quizAnswered && feedbackText.indexOf('答對') !== -1) {
      fill(0, 130, 40);
    } else {
      fill(190, 20, 20);
    }
    text(feedbackText, box.x + box.w / 2, box.y + box.h * 0.91);
    textStyle(NORMAL);
  }

  pop();
}

function mousePressed() {
  if (!isNearChar2 || !quizData || optionButtons.length === 0) return;

  for (let i = 0; i < optionButtons.length; i++) {
    const btn = optionButtons[i];
    const clicked =
      mouseX >= btn.x &&
      mouseX <= btn.x + btn.w &&
      mouseY >= btn.y &&
      mouseY <= btn.y + btn.h;

    if (clicked) {
      quizAnswered = true;
      if (btn.value === quizData.answer) {
        feedbackText = '答對了！放煙火慶祝！';
        startFireworks(3000);
      } else {
        feedbackText = '答錯了！正確答案是 ' + quizData.answer;
        startLightning(3000);
      }
      break;
    }
  }
}

// ===== 三秒煙火與閃電特效 =====
function startFireworks(durationMs) {
  effectType = 'fireworks';
  effectEndTime = millis() + durationMs;
  fireworkParticles = [];
  fireworkBurstTimer = 0;
  spawnFireworkBurst(width * 0.3, height * 0.3);
  spawnFireworkBurst(width * 0.7, height * 0.3);
}

function spawnFireworkBurst(cx, cy) {
  const hueColors = [
    color(255, 80, 80),
    color(255, 220, 60),
    color(80, 240, 140),
    color(80, 190, 255),
    color(230, 110, 255)
  ];
  const baseColor = random(hueColors);

  for (let i = 0; i < 45; i++) {
    const angle = random(TWO_PI);
    const speed = random(2, 8);
    fireworkParticles.push({
      x: cx,
      y: cy,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      alpha: 255,
      size: random(4, 8),
      col: baseColor
    });
  }
}

function startLightning(durationMs) {
  effectType = 'lightning';
  effectEndTime = millis() + durationMs;
}

function updateAndDrawEffects() {
  if (effectType === 'none') return;

  if (millis() > effectEndTime) {
    effectType = 'none';
    fireworkParticles = [];
    return;
  }

  if (effectType === 'fireworks') {
    fireworkBurstTimer++;
    if (fireworkBurstTimer % 22 === 0) {
      spawnFireworkBurst(random(width * 0.15, width * 0.85), random(height * 0.15, height * 0.55));
    }

    push();
    noStroke();
    for (let i = fireworkParticles.length - 1; i >= 0; i--) {
      const p = fireworkParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.alpha -= 4.5;

      if (p.alpha <= 0) {
        fireworkParticles.splice(i, 1);
      } else {
        fill(red(p.col), green(p.col), blue(p.col), p.alpha);
        ellipse(p.x, p.y, p.size, p.size);
      }
    }
    pop();
  } else if (effectType === 'lightning') {
    push();
    if (random() < 0.35) {
      fill(255, 255, 220, random(40, 110));
      noStroke();
      rect(0, 0, width, height);
    }

    const boltCount = random() < 0.5 ? 2 : 1;
    for (let b = 0; b < boltCount; b++) {
      let lx = random(width * 0.15, width * 0.85);
      let ly = 0;

      stroke(255, 250, 140, 230);
      strokeWeight(random(3, 6));
      noFill();

      beginShape();
      vertex(lx, ly);
      while (ly < height * 0.85) {
        lx += random(-35, 35);
        ly += random(25, 55);
        vertex(lx, ly);
      }
      endShape();
    }
    pop();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  syncLayout();
}