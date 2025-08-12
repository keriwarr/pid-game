# Vertical Drone Control Game - Level Design

## Core Mechanics
- **Controls**: Player adjusts PID parameters via sliders (P, I, D gains)
- **Drone**: Weightless spacecraft initially, becomes weighted when carrying cargo
- **Physics**: Simple but accurate - thrust acceleration, velocity, position
- **Visual Feedback**: Position, velocity vector, error line, control components

---

## Phase 1: Manual Control (Why We Need Automation)

### Level 1: "First Flight"
**Goal**: Reach the landing platform  
**Controls**: Direct thrust via up/down arrows or mouse  
**Challenge**: Get a feel for momentum - releasing thrust doesn't stop movement  
**Success**: Touch the platform (velocity doesn't matter)  
**Visual**: Just the drone and target platform  
**Lesson**: "You made it! But notice how you overshoot when you cut thrust..."

### Level 2: "Steady Hover"
**Goal**: Stay within the target zone for 5 seconds  
**Controls**: Same manual thrust  
**Challenge**: Constant micro-adjustments needed  
**Success**: Timer fills while in zone  
**Visual**: Zone boundaries clearly marked, timer display  
**Lesson**: "This is exhausting! What if the drone could do this automatically?"

---

## Phase 2: P Control (The Power and Problem of Proportional)

### Level 3: "Autopilot Engaged"
**Goal**: Reach three platforms in sequence (30 seconds total)  
**Controls**: Adjust P gain slider (0.1 to 2.0)  
**Setup**: Drone now uses P control: thrust = P × (target - position)  
**Challenge**: Find a P value that works for all three platforms  
**Success**: Touch all three platforms  
**Visual**: Error line appears (glowing line from drone to target)  
**Discovery**: Low P = slow approach, High P = oscillation  
**Lesson**: "P control works! Though high values cause bouncing..."

### Level 4: "The Speed Challenge"  
**Goal**: Reach five platforms, each within 3 seconds  
**Controls**: Same P gain slider  
**Challenge**: Need high P for speed, but it causes wild oscillation  
**Success**: Hit all targets in time (oscillation is fine!)  
**Visual**: Timer bar for each segment, ghost trail showing path  
**Lesson**: "Fast response means oscillation. We need something to oppose velocity..."

---

## Phase 3: D Control (Damping the Motion)

### Level 5: "Smooth Operator"
**Goal**: Land on platform with velocity < 0.5 m/s  
**Controls**: P gain and D gain sliders  
**Setup**: Drone uses PD control: thrust = P×error - D×velocity  
**Challenge**: Tune both parameters for gentle landing  
**Success**: Soft touchdown (velocity bar must be in green zone)  
**Visual**: Velocity vector appears as arrow, landing zone has velocity meter  
**Discovery**: D term acts like brakes  
**Lesson**: "Perfect! D dampens the motion without making it sluggish"

### Level 6: "Cargo Delivery"
**Goal**: Pick up package, deliver to platform, maintain position for 3 seconds  
**Controls**: P and D gains  
**Setup**: Package adds weight when attached (gravity = -2 m/s²)  
**Challenge**: Drone sags when picking up package, can't hold position  
**Success**: Just reaching platform is success (holding fails)  
**Visual**: Package glows when attached, weight indicator shows "HEAVY"  
**Lesson**: "We delivered it, but can't hover! PD can't fight constant forces..."

---

## Phase 4: I Control (Memory and Persistence)

### Level 7: "Steady State"
**Goal**: Hold position at platform for 10 seconds while carrying cargo  
**Controls**: P, I, and D gain sliders  
**Setup**: Full PID control, I term accumulates position error over time  
**Challenge**: Tune I to provide steady thrust against gravity  
**Success**: Stay in zone for full duration  
**Visual**: I term shown as steady thrust indicator (white flame that grows/shrinks)  
**Discovery**: I term "remembers" the error and compensates  
**Lesson**: "The I term learns how much thrust we need to hover!"

### Level 8: "The Complete Route"
**Goal**: Pick up three packages of different weights, deliver each to different heights  
**Controls**: Full PID gains  
**Setup**: Light (1kg), Medium (2kg), Heavy (3kg) packages  
**Challenge**: Same PID must handle different weights reasonably well  
**Success**: Deliver all three within time limits  
**Visual**: Package weight shown, "adaptation" meter shows controller performance  
**Note**: In reality, integral windup would be an issue, but we're keeping it simple  
**Lesson**: "Your PID controller handles different scenarios! This is real control engineering."

---

## Visual Language Evolution

**Phase 1 (Manual)**
- Just drone and platforms
- Simple thrust flames

**Phase 2 (P Control)**  
- Error line appears (cyan glow from drone to target)
- P thrust shown as blue flame (size ∝ P×error)

**Phase 3 (D Control)**
- Velocity vector appears (orange arrow)
- D thrust shown as orange side thrusters (opposes motion)

**Phase 4 (I Control)**
- I thrust shown as steady white flame
- Accumulated error shown as fill meter (not growing glow - just a bar that fills/empties)

---

## Implementation Notes

### Physics (per frame at 60fps)
```
error = target_position - drone.position
p_thrust = P_gain * error
d_thrust = -D_gain * drone.velocity  
i_accumulator += error * dt
i_thrust = I_gain * i_accumulator

total_thrust = p_thrust + d_thrust + i_thrust
drone.acceleration = total_thrust - gravity  // gravity = 0 initially, then -2 with cargo
drone.velocity += drone.acceleration * dt
drone.position += drone.velocity * dt
```

### Tuning Ranges
- P: 0.0 to 5.0 (sweet spot ~1.5)
- I: 0.0 to 2.0 (sweet spot ~0.5) 
- D: 0.0 to 3.0 (sweet spot ~1.0)

### Success Metrics
- Each level has clear, achievable goals
- Failure is informative, not punishing
- Optional challenges: tune for minimal overshoot, fastest time, smoothest path

---

## Future Phases (Brief Ideas)

**Phase 5: Disturbances**
- Wind gusts as random forces
- Sensor noise affecting measurements

**Phase 6: Constraints**  
- Thrust limits (saturation)
- Dead zones (minimum thrust to move)

**Phase 7: Coupling**
- Two drones maintaining formation
- Tethered cargo (pendulum dynamics)

But the core game (Phases 1-4) tells a complete story: from manual control to full PID.