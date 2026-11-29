// vehicles.js — the driveable car and the wrecking ball. The car is a
// chassis on two real wheel bodies, held by stiff axle constraints in a
// non-colliding group; driving means spinning the wheels and letting their
// grip do the work, so the car climbs, tips and lands like a physical
// thing rather than a sprite on rails.

const { Bodies, Body, Composite, Constraint } = window.Matter;

// Build a car centred at (x, y): chassis, cabin and two motor wheels.
// Returns { chassis, wheels, all } — add `all` to the world.
export function buildCar(x, y, materialKey = 'metal') {
  const group = Body.nextGroup(true);
  const wheelR = 19;
  const chassisW = 118;
  const chassisH = 22;

  const chassis = Bodies.rectangle(x, y, chassisW, chassisH, {
    collisionFilter: { group },
    density: 0.0016, friction: 0.4, frictionAir: 0.012, chamfer: { radius: 6 },
  });
  chassis.plugin = chassis.plugin || {};
  chassis.plugin.tw = { kind: 'car-chassis', material: materialKey };

  const cabin = Bodies.rectangle(x - 8, y - 21, 56, 20, {
    collisionFilter: { group },
    density: 0.0009, friction: 0.4, frictionAir: 0.012, chamfer: { radius: 7 },
  });
  cabin.plugin = cabin.plugin || {};
  cabin.plugin.tw = { kind: 'car-cabin', material: materialKey };

  const bodyJoin = Constraint.create({
    bodyA: chassis, pointA: { x: -8, y: -10 },
    bodyB: cabin, pointB: { x: 0, y: 10 },
    stiffness: 0.95, length: 0, damping: 0.1,
  });

  const wheels = [];
  const axles = [];
  for (const dx of [-38, 38]) {
    const wheel = Bodies.circle(x + dx, y + 16, wheelR, {
      collisionFilter: { group },
      density: 0.0018, friction: 1.35, frictionStatic: 1.6, restitution: 0.15, frictionAir: 0.008,
    });
    wheel.plugin = wheel.plugin || {};
    wheel.plugin.tw = { kind: 'car-wheel', material: 'rubber', r: wheelR };
    const axle = Constraint.create({
      bodyA: chassis, pointA: { x: dx, y: 12 },
      bodyB: wheel, pointB: { x: 0, y: 0 },
      stiffness: 0.85, length: 4, damping: 0.12,
    });
    wheels.push(wheel);
    axles.push(axle);
  }

  const car = {
    chassis, cabin, wheels,
    all: [chassis, cabin, ...wheels, bodyJoin, ...axles],
    drive: 0, // -1 reverse, 0 idle, 1 forward; set by input each frame
  };
  chassis.plugin.tw.car = car;
  return car;
}

// Spin the wheels toward the drive direction. Called every simulation
// step; grip and weight transfer do the rest.
export function driveCar(car, maxSpin = 0.62) {
  if (!car || car.drive === 0) return;
  const target = car.drive * maxSpin;
  for (const wheel of car.wheels) {
    const next = wheel.angularVelocity + (target - wheel.angularVelocity) * 0.35;
    Body.setAngularVelocity(wheel, next);
  }
}

// A wrecking ball: a heavy steel sphere hung from a fixed anchor by a
// chain of short links, ready to swing into whatever stands nearby.
export function buildWreckingBall(world, anchorX, anchorY, length = 170, radius = 30) {
  const links = 7;
  const parts = [];
  let prev = null;
  let lastX = anchorX;
  let lastY = anchorY;
  for (let i = 0; i < links; i += 1) {
    const t = (i + 1) / (links + 1);
    const x = anchorX + (0) * t;
    const y = anchorY + length * t;
    const link = Bodies.circle(x, y, 4, {
      density: 0.002, friction: 0.3, collisionFilter: { group: Body.nextGroup(true) },
    });
    link.plugin = link.plugin || {};
    link.plugin.tw = { kind: 'chain-link', material: 'metal', r: 4 };
    const joint = Constraint.create({
      bodyA: prev || undefined,
      pointA: prev ? { x: 0, y: 0 } : { x: anchorX, y: anchorY },
      bodyB: link, pointB: { x: 0, y: 0 },
      stiffness: 0.9, length: length / (links + 1), damping: 0.04,
    });
    parts.push(link, joint);
    prev = link; lastX = x; lastY = y;
  }
  const ball = Bodies.circle(lastX, lastY + radius * 0.4, radius, {
    density: 0.006, friction: 0.5, frictionStatic: 0.6, restitution: 0.2,
  });
  ball.plugin = ball.plugin || {};
  ball.plugin.tw = { kind: 'wrecking-ball', material: 'metal', r: radius };
  const hitch = Constraint.create({
    bodyA: prev, pointA: { x: 0, y: 0 },
    bodyB: ball, pointB: { x: 0, y: -radius * 0.55 },
    stiffness: 0.9, length: 8, damping: 0.04,
  });
  parts.push(ball, hitch);
  Composite.add(world, parts);
  return { ball, parts };
}
