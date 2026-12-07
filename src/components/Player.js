import * as THREE from 'three';

export class Player {
  constructor(camera, scene, input, world) {
    this.camera = camera;
    this.scene = scene;
    this.input = input;
    this.world = world;

    // Movement
    this.velocity = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.moveSpeed = 5.5;
    this.sprintMultiplier = 1.6;
    this.crouchMultiplier = 0.45;
    this.acceleration = 45;
    this.deceleration = 25;
    this.airAcceleration = 15;
    this.airControl = 0.3;

    // Jumping
    this.jumpForce = 9.5;
    this.gravity = 28;
    this.grounded = false;
    this.coyoteTime = 0;
    this.coyoteMax = 0.12;
    this.jumpBuffer = 0;
    this.jumpBufferMax = 0.15;

    // Stance
    this.stance = 'stand'; // stand, crouch, prone
    this.standHeight = 1.7;
    this.crouchHeight = 1.1;
    this.proneHeight = 0.4;
    this.currentHeight = this.standHeight;
    this.targetHeight = this.standHeight;
    this.heightLerp = 15;

    // Camera bob
    this.bobCycle = 0;
    this.bobIntensity = 0.018;
    this.bobFrequency = 8;

    // Lean
    this.lean = 0;
    this.targetLean = 0;
    this.leanSpeed = 8;
    this.maxLean = 0.25;

    // Recoil
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilRecovery = 12;

    // Collision
    this.colliderRadius = 0.35;
    this.colliderHalfHeight = 1.7;
    this.feetRaycaster = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 1.05);

    // Interaction
    this.interactRaycaster = new THREE.Raycaster();
    this.interactDistance = 3;

    // Camera reference for weapon
    this.cameraTarget = new THREE.Vector3();
  }

  update(dt, elapsed) {
    this.handleStance(dt);
    this.handleMovement(dt);
    this.handleJump(dt);
    this.applyGravity(dt);
    this.handleCollisions(dt);
    this.updateCamera(dt, elapsed);
    this.handleLean(dt);
    this.handleRecoilRecovery(dt);
    this.updateHeight(dt);
  }

  handleStance(dt) {
    if (this.input.isCrouching()) {
      if (this.stance !== 'crouch' && this.stance !== 'prone') {
        this.stance = 'crouch';
        this.targetHeight = this.crouchHeight;
      }
    } else if (this.stance === 'crouch' || this.stance === 'prone') {
      // Check if we can stand up
      if (this.canStand()) {
        this.stance = 'stand';
        this.targetHeight = this.standHeight;
      }
    }
  }

  canStand() {
    const check = new THREE.Raycaster(this.camera.position.clone(), new THREE.Vector3(0, 1, 0), 0, this.standHeight + 0.1);
    const hits = check.intersectObjects(this.world.colliders, true);
    return hits.length === 0;
  }

  handleMovement(dt) {
    const inputDir = this.input.getMovementVector();
    if (inputDir.x === 0 && inputDir.z === 0) return;

    // Convert to world space based on camera yaw
    const yaw = this.camera.rotation.y;
    this.direction.set(inputDir.x, 0, inputDir.z).normalize();
    this.direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);

    const speed = this.getCurrentSpeed();
    const accel = this.grounded ? this.acceleration : this.airAcceleration * this.airControl;

    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, this.direction.x * speed, 1 - Math.exp(-accel * dt));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, this.direction.z * speed, 1 - Math.exp(-accel * dt));

    // Camera bob when moving
    const speedRatio = new THREE.Vector2(this.velocity.x, this.velocity.z).length() / speed;
    if (speedRatio > 0.1 && this.grounded) {
      this.bobCycle += dt * this.bobFrequency * speedRatio;
    }
  }

  getCurrentSpeed() {
    let mult = 1;
    if (this.input.isSprinting() && this.stance === 'stand' && this.grounded) mult = this.sprintMultiplier;
    else if (this.stance === 'crouch') mult = this.crouchMultiplier;
    else if (this.stance === 'prone') mult = this.crouchMultiplier * 0.5;
    return this.moveSpeed * mult;
  }

  handleJump(dt) {
    if (this.input.isJumping()) this.jumpBuffer = this.jumpBufferMax;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.grounded) this.coyoteTime = this.coyoteMax;
    else this.coyoteTime = Math.max(0, this.coyoteTime - dt);

    if (this.jumpBuffer > 0 && this.coyoteTime > 0 && this.stance !== 'prone') {
      this.velocity.y = this.jumpForce;
      this.grounded = false;
      this.coyoteTime = 0;
      this.jumpBuffer = 0;
    }
  }

  applyGravity(dt) {
    this.velocity.y -= this.gravity * dt;
  }

  handleCollisions(dt) {
    // Predict next position
    const nextPos = this.camera.position.clone().addScaledVector(this.velocity, dt);

    // Horizontal collision (slide along walls)
    const horizontalVel = new THREE.Vector3(this.velocity.x, 0, this.velocity.z);
    if (horizontalVel.length() > 0.01) {
      const horizontalDir = horizontalVel.clone().normalize();
      const horizontalDist = horizontalVel.length() * dt + 0.35;
      const ray = new THREE.Raycaster(this.camera.position.clone(), horizontalDir, 0, horizontalDist);
      const hits = ray.intersectObjects(this.world.colliders, true);
      if (hits.length > 0) {
        const hit = hits[0];
        const slideDir = new THREE.Vector3().crossVectors(hit.face.normal, new THREE.Vector3(0, 1, 0)).normalize();
        if (slideDir.length() > 0.001) {
          this.velocity.x = slideDir.x * horizontalVel.length();
          this.velocity.z = slideDir.z * horizontalVel.length();
        } else {
          this.velocity.x = 0;
          this.velocity.z = 0;
        }
      }
    }

    // Vertical collision
    this.feetRaycaster.set(this.camera.position.clone(), new THREE.Vector3(0, -1, 0));
    this.feetRaycaster.far = this.currentHeight * 0.5 + 0.1 + Math.abs(Math.min(0, this.velocity.y * dt));
    const groundHits = this.feetRaycaster.intersectObjects(this.world.colliders, true);

    if (this.velocity.y <= 0 && groundHits.length > 0) {
      const hit = groundHits[0];
      if (hit.distance <= this.currentHeight * 0.5 + 0.1) {
        this.camera.position.y = hit.point.y + this.currentHeight * 0.5;
        this.velocity.y = 0;
        this.grounded = true;
      }
    } else {
      this.grounded = false;
    }

    // Ceiling check
    if (this.velocity.y > 0) {
      const ceilingRay = new THREE.Raycaster(this.camera.position.clone(), new THREE.Vector3(0, 1, 0), 0, this.currentHeight * 0.5 + 0.1);
      const ceilingHits = ceilingRay.intersectObjects(this.world.colliders, true);
      if (ceilingHits.length > 0) {
        this.velocity.y = 0;
      }
    }

    // Apply final position
    this.camera.position.addScaledVector(this.velocity, dt);
  }

  updateCamera(dt, elapsed) {
    // Bob
    const bobX = Math.sin(this.bobCycle) * this.bobIntensity * (this.stance === 'crouch' ? 0.5 : 1);
    const bobY = Math.abs(Math.sin(this.bobCycle * 2)) * this.bobIntensity * 0.5 * (this.stance === 'crouch' ? 0.5 : 1);

    // Lean
    this.cameraTarget.copy(this.camera.position);
    this.cameraTarget.x += this.lean;
    this.cameraTarget.y += bobY;
    this.cameraTarget.z += bobX;

    this.camera.position.lerp(this.cameraTarget, 0.15);

    // Recoil
    this.camera.rotation.x += this.recoilPitch;
    this.camera.rotation.y += this.recoilYaw;
    this.camera.rotation.z = this.lean * 0.8;

    // Clamp pitch
    this.camera.rotation.x = THREE.MathUtils.clamp(this.camera.rotation.x, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
  }

  handleLean(dt) {
    this.targetLean = 0;
    if (this.input.isKeyDown('KeyQ')) this.targetLean = -this.maxLean;
    if (this.input.isKeyDown('KeyE')) this.targetLean = this.maxLean;
    this.lean = THREE.MathUtils.lerp(this.lean, this.targetLean, 1 - Math.exp(-this.leanSpeed * dt));
  }

  handleRecoilRecovery(dt) {
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, 1 - Math.exp(-this.recoilRecovery * dt));
    this.recoilYaw = THREE.MathUtils.lerp(this.recoilYaw, 0, 1 - Math.exp(-this.recoilRecovery * dt));
  }

  updateHeight(dt) {
    this.currentHeight = THREE.MathUtils.lerp(this.currentHeight, this.targetHeight, 1 - Math.exp(-this.heightLerp * dt));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.currentHeight * 0.5 + (this.grounded ? 0 : 0), 0.1);
  }

  applyRecoil(pitch, yaw) {
    this.recoilPitch -= pitch;
    this.recoilYaw += (Math.random() - 0.5) * yaw * 2;
  }

  rotateCamera(dx, dy) {
    const sensitivity = 0.0022;
    this.camera.rotation.y -= dx * sensitivity;
    this.camera.rotation.x -= dy * sensitivity;
    this.camera.rotation.x = THREE.MathUtils.clamp(this.camera.rotation.x, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
  }

  getForwardVector() {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyQuaternion(this.camera.quaternion);
    dir.y = 0;
    dir.normalize();
    return dir;
  }

  getRightVector() {
    const dir = new THREE.Vector3(1, 0, 0);
    dir.applyQuaternion(this.camera.quaternion);
    dir.y = 0;
    dir.normalize();
    return dir;
  }

  getCameraPosition() {
    return this.camera.position.clone();
  }

  getCameraDirection() {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyQuaternion(this.camera.quaternion);
    return dir;
  }
}