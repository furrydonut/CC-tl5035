let video;
let handPose;
let hands = [];

let bunnyModel = null;
let bunnyTex = null;
let useExternalBunny = false;

let kittyModel = null;
let kittyTex = null;
let useExternalKitty = false;

let gameStarted = false;
let hudLayer;

let currentFoodType = "milkshake";
let foodVisible = true;

let foodTargetX = 0;
let foodSmoothX = 0;
let foodY = -260;
let foodVelY = 0;
let foodOnTable = false;

let foodTargetZ = 15;
let foodSmoothZ = 15;

let catEatTimer = 0;
let bunnyEatTimer = 0;
let wrongShakeTimer = 0;
let wrongCooldown = 0;

let bunnyStreak = 0;
let bunnyExploded = false;
let explosionParticles = [];

const CAT_X = -120;
const CAT_Z = -35;
const BUNNY_X = 120;
const BUNNY_Z = -25;

const TABLE_TOP_Y = 92;
const TABLE_W = 540;
const TABLE_H = 500;

const DROP_START_Y = -260;
const FOOD_DROP_Z = 40;
const FOOD_BOTTOM_OFFSET = 22;
const REST_Y = TABLE_TOP_Y - FOOD_BOTTOM_OFFSET;
const EAT_RADIUS = 68;

async function setup() {
  createCanvas(800, 600, WEBGL);
  noStroke();

  hudLayer = createGraphics(width, height);
  hudLayer.textFont("sans-serif");

  // Capture and flip the video
  video = createCapture(VIDEO, { flipped: true });
  video.size(800, 600);
  video.hide();

  handPose = await ml5.handPose({ maxHands: 1, flipped: true });
  handPose.detectStart(video, gotHands);

  // Load bunny and kitty model
  bunnyModel = await loadModel("assets/bunny.obj", ".obj", true);
  bunnyTex = await loadImage("assets/bunny_tex.png");

  kittyModel = await loadModel("assets/kitty.obj", ".obj", true);
  kittyTex = await loadImage("assets/kitty_tex.png");

  spawnRandomFood();
}

function gotHands(results) {
  hands = results || [];
}

// Spawn milkshake and pancake randomly, 80% chance of the pancake
function spawnRandomFood() {
  if (random() < 0.2) {
    currentFoodType = "milkshake";
  } else {
    currentFoodType = "pancake";
  }
  foodVisible = true;
  foodTargetX = 0;
  foodSmoothX = 0;
  foodY = DROP_START_Y;
  foodVelY = 0;
  foodOnTable = false;
  foodTargetZ = FOOD_DROP_Z;
  foodSmoothZ = FOOD_DROP_Z;
}

function spawnExplosion() {
  bunnyExploded = true;
  foodVisible = false;
  explosionParticles = [];

  //Generate 40 particles with gravity and life at the position of Bunny 
  for (let i = 0; i < 40; i++) {
    let angle = random(TWO_PI);
    let speed = random(2.5, 8.5);
    explosionParticles.push({
      x: BUNNY_X,
      y: 20,
      z: BUNNY_Z,
      vx: cos(angle) * speed,
      vy: random(-9, -2),
      vz: sin(angle) * speed,
      size: random(7, 16),
      life: 70,
      color: random([
        [255, 195, 210],
        [255, 230, 120],
        [255, 110, 110],
        [255, 255, 255],
      ]),
    });
  }
}

function draw() {
  background(40);

  drawVideoBackground();

  // Fixed camera angle and lighting
  //also affect the video plane
 camera(0, -10, 600, 0, 25, 0, 0, 1, 0);
  //To navigate in 3d space
  //orbitControl()
  ambientLight(250);
  directionalLight(230, 200, 200, 0.3, 0.5, -0.8);
  // pointLight(220, 235, 255, 0, -140, 260);

  // Let the food fall and bounce off the table a bit
  if (gameStarted && !bunnyExploded && foodVisible && !foodOnTable) {
    //Falling speed
    foodVelY += 0.85;
    foodY += foodVelY;

    if (foodY + FOOD_BOTTOM_OFFSET >= TABLE_TOP_Y) {
      foodY = REST_Y;
      if (abs(foodVelY) > 2.2) {
        foodVelY = -foodVelY * 0.32;
      } else {
        foodVelY = 0;
        foodOnTable = true;
      }
    }
  }

  // Find the finger tip
  let indexTip = null;
  if (hands && hands.length > 0 && hands[0].keypoints && hands[0].keypoints[8]) {
    indexTip = hands[0].keypoints[8];
  }

  // When the food is on the table
  // map the distence of finger tip to position of the food
  if (gameStarted && !bunnyExploded && indexTip && foodOnTable) {
    foodTargetX = map(indexTip.x, 80, width - 80, -155, 155, true);
    // foodTargetZ = map(indexTip.y, 120, height - 120, -25, 65, true);
  }

  foodSmoothX = lerp(foodSmoothX, foodTargetX, 0.16);
  // foodSmoothZ = lerp(foodSmoothZ, foodTargetZ, 0.16);

  if (wrongCooldown > 0) wrongCooldown--;
  if (wrongShakeTimer > 0) wrongShakeTimer--;

  // Kitty only drinks the milkshake, and bunny only eats pancake
  // find the distance between food and characters
  if (gameStarted && !bunnyExploded && foodVisible && foodOnTable) {
    let dxToCat = abs(foodSmoothX - CAT_X);
    let dxToBunny = abs(foodSmoothX - BUNNY_X);

    // When the food is correct, hide the food and jump a bit
    if (dxToCat < EAT_RADIUS) {
      if (currentFoodType === "milkshake") {
        foodVisible = false;
        catEatTimer = 32;
        bunnyStreak = 0;
        spawnRandomFood();
      } else if (wrongCooldown <= 0) {
        wrongShakeTimer = 20;
        wrongCooldown = 35;
        foodTargetX = CAT_X + 70;
        foodTargetZ = FOOD_DROP_Z;
      }
    } else if (dxToBunny < EAT_RADIUS) {
      if (currentFoodType === "pancake") {
        foodVisible = false;
        bunnyEatTimer = 32;
        bunnyStreak++;
        if (bunnyStreak >= 4) {
          spawnExplosion();
        } else {
          spawnRandomFood();
        }
      } else if (wrongCooldown <= 0) {
        wrongShakeTimer = 20;
        wrongCooldown = 35;
        foodTargetX = BUNNY_X - 70;
        foodTargetZ = FOOD_DROP_Z;
      }
    }
  }

  // Remove the animation or else it keeps jumoing
  if (catEatTimer > 0) catEatTimer--;
  if (bunnyEatTimer > 0) bunnyEatTimer--;

  // Draw table, kitty, and bunny
  drawTableFlatBlock();
  drawCat3D(CAT_X, 20, CAT_Z, catEatTimer > 0);

  //Only draw explosion particles if bunny explodes
  if (!bunnyExploded) {
    drawBunny3D(BUNNY_X, 20, BUNNY_Z, bunnyEatTimer > 0);
  }
  drawExplosionParticles();

 //Check the food type, is it milkshake or pancake
  if (foodVisible) {
    let shakeX = wrongShakeTimer > 0 ? sin(frameCount * 0.9) * 8 : 0;
    if (currentFoodType === "milkshake") {
      drawMilkshake3D(foodSmoothX + shakeX, foodY, foodSmoothZ);
    } else {
      drawPancake3D(foodSmoothX + shakeX, foodY, foodSmoothZ);
    }
  }

  // Draw the instruction at the start
  hudLayer.clear();
  if (indexTip) {
    hudLayer.push();
    hudLayer.fill(255, 0, 0);
    hudLayer.noStroke();
    hudLayer.ellipse(indexTip.x, indexTip.y, 12, 12);
    hudLayer.pop();
  }

  if (!gameStarted) {
    hudLayer.push();
    hudLayer.fill(0, 180);
    hudLayer.noStroke();
    hudLayer.rect(0, 0, width, height);

    hudLayer.fill(255);
    hudLayer.textAlign(CENTER, CENTER);
    hudLayer.textSize(22);
    hudLayer.text(
      "Press any to start. \nBunny eats pancake, kitty drinks milkshake",
      width / 2,
      height / 2
    );
    hudLayer.pop();
  }

  //No camera or lighting influence
  push();
  noLights();
  resetMatrix();
  ortho(-width / 2, width / 2, -height / 2, height / 2, -1000, 1000);
  imageMode(CENTER);
  image(hudLayer, 0, 0, width, height);
  pop();
}

//Exlposion effect to mimic the blow-up of bunny
function drawExplosionParticles() {
  if (!bunnyExploded) return;

  for (let i = explosionParticles.length - 1; i >= 0; i--) {
    let p = explosionParticles[i];
    p.vy += 0.28;
    p.x += p.vx;
    p.y += p.vy;
    p.z += p.vz;
    p.life--;

    push();
    translate(p.x, p.y, p.z);
    fill(p.color[0], p.color[1], p.color[2]);
    noStroke();
    sphere(p.size * (p.life / 70));
    pop();

    if (p.life <= 0) {
      explosionParticles.splice(i, 1);
    }
  }
}

function drawVideoBackground() {
  push();
  noLights();
  resetMatrix();

  imageMode(CENTER);
  image(video, 0, 0, width, height);
  pop();
}

// Table
function drawTableFlatBlock() {
  push();
  noLights();
  translate(0, TABLE_TOP_Y + TABLE_H * 0.5, 100);
  fill(139, 0, 0);
  rectMode(CENTER);
  rect(0, 0, TABLE_W, TABLE_H, 10);
  pop();
}

// Kitty with texture
function drawCat3D(x, y, z, eating) {
  push();
  translate(x, y, z);
  if (eating) {
    let hop = sin(frameCount * 0.45) * 8;
    translate(0, -abs(hop), 0);
    scale(1.14, 0.88, 1.14);
  }

  rotateX(PI);
  rotateY(PI - QUARTER_PI);
  translate(100, -30, 10);
  texture(kittyTex);
  model(kittyModel);
  pop();
}

// Bunny with texture
function drawBunny3D(x, y, z, eating) {
  push();
  translate(x, y, z);
  if (eating) {
    let hop = sin(frameCount * 0.45) * 8;
    translate(0, -abs(hop), 0);
    scale(1.14, 0.88, 1.14);
  }

  rotateX(PI);
  rotateY(PI + QUARTER_PI);
  translate(-100, -30, 10);
  texture(bunnyTex);
  model(bunnyModel);
  pop();
}

// Milkshake and pancake
function drawMilkshake3D(x, y, z) {
  push();
  translate(x, y, z);
  rotateY(0.25);

  fill(255, 240, 246);
  cylinder(20, 44);

  push();
  translate(0, -24, 0);
  fill(255, 255, 255);
  sphere(19);
  pop();

  push();
  translate(6, -34, 0);
  rotateZ(-0.2);
  fill(245, 95, 130);
  cylinder(3, 30);
  pop();
  pop();
}

function drawPancake3D(x, y, z) {
  push();
  translate(x, y, z);
  rotateY(0.25);

  fill(218, 150, 72);
  push();
  translate(0, 14, 0);
  cylinder(30, 9);
  pop();

  push();
  translate(0, 4, 0);
  cylinder(28, 9);
  pop();

  push();
  translate(0, -6, 0);
  cylinder(26, 9);
  pop();

  push();
  translate(0, -14, 0);
  fill(250, 212, 92);
  box(14, 7, 14);
  pop();
  pop();
}

function keyPressed() {
  if (!gameStarted) {
    gameStarted = true;
    spawnRandomFood();
  }
}

function mousePressed() {
  if (!gameStarted) {
    gameStarted = true;
    spawnRandomFood();
  }
}