export interface RoutineStep {
  label: string;
  seconds: number;
  cue: string;
}

export interface Routine {
  id: string;
  title: string;
  subtitle: string;
  category: "stretch" | "strength" | "breathe" | "wind-down";
  minutes: number;
  level: "beginner" | "intermediate";
  color: string;
  softColor: string;
  steps: RoutineStep[];
  safety: string;
}

export const ROUTINE_SAFETY =
  "Move slowly and stay within a comfortable range. Stop if you feel pain, dizziness, or shortness of breath. This is general movement guidance, not medical advice.";

export const ROUTINE_LIBRARY: Routine[] = [
  {
    id: "desk-reset",
    title: "Desk reset",
    subtitle: "A gentle 5-minute unbend for neck, shoulders, wrists, and hips.",
    category: "stretch",
    minutes: 5,
    level: "beginner",
    color: "#0f766e",
    softColor: "#d9f2ee",
    safety: ROUTINE_SAFETY,
    steps: [
      { label: "Settle in", seconds: 20, cue: "Sit tall. Let your shoulders drop away from your ears." },
      { label: "Neck turns", seconds: 40, cue: "Slowly look left, hold, then right. Keep the movement small." },
      { label: "Shoulder rolls", seconds: 35, cue: "Roll your shoulders back in slow, full circles." },
      { label: "Seated twist", seconds: 50, cue: "Turn gently to one side, breathe, then switch. Keep hips facing forward." },
      { label: "Wrist release", seconds: 35, cue: "Stretch one arm forward, gently draw fingers down, then swap." },
      { label: "Standing hinge", seconds: 45, cue: "Stand, soften your knees, and hinge forward with a long spine." },
      { label: "Calf raises", seconds: 35, cue: "Rise onto the balls of your feet, pause, and lower slowly." },
      { label: "Box breathing", seconds: 60, cue: "Inhale 4, hold 4, exhale 4, hold 4. Repeat at your pace." },
    ],
  },
  {
    id: "full-body-10",
    title: "Full-body ten",
    subtitle: "A beginner-friendly strength and mobility session with no equipment.",
    category: "strength",
    minutes: 10,
    level: "beginner",
    color: "#be185d",
    softColor: "#ffe1ec",
    safety: ROUTINE_SAFETY,
    steps: [
      { label: "March in place", seconds: 60, cue: "Start easy. Let your arms swing naturally and find a steady rhythm." },
      { label: "Squats", seconds: 45, cue: "Sit back as if toward a chair, keep knees tracking over toes." },
      { label: "Knee push-ups", seconds: 40, cue: "Hands under shoulders, body in one line. Lower with control." },
      { label: "Glute bridge", seconds: 45, cue: "Feet hip-width, press through heels, lift hips without arching your back." },
      { label: "Bird dog", seconds: 40, cue: "On all fours, reach opposite arm and leg. Keep your back steady." },
      { label: "Dead bug", seconds: 40, cue: "Lie on your back, lower opposite arm and leg slowly. Keep your lower back down." },
      { label: "March it out", seconds: 45, cue: "Stand up and shake out your arms and legs." },
      { label: "Child's pose", seconds: 60, cue: "Kneel, sit back toward your heels, and breathe into your back." },
      { label: "Slow breathing", seconds: 60, cue: "Inhale through your nose, exhale longer than you inhale." },
    ],
  },
  {
    id: "breathe-5",
    title: "Five-minute calm",
    subtitle: "A simple box-breathing and body-scan break for a busy day.",
    category: "breathe",
    minutes: 5,
    level: "beginner",
    color: "#0369a1",
    softColor: "#dcefff",
    safety: ROUTINE_SAFETY,
    steps: [
      { label: "Arrive", seconds: 30, cue: "Find a comfortable seat. Let your hands rest and soften your jaw." },
      { label: "Notice", seconds: 30, cue: "Notice your breath without changing it. Name one thing you can hear." },
      { label: "Box breathing", seconds: 120, cue: "Inhale 4, hold 4, exhale 4, hold 4. If that feels long, shorten the count." },
      { label: "Body scan", seconds: 60, cue: "Move your attention from forehead to feet. Unclench what you find." },
      { label: "Choose a word", seconds: 30, cue: "Pick one gentle word for the rest of your day. Breathe it in." },
      { label: "Return", seconds: 30, cue: "Wiggle your fingers and toes. Open your eyes when you're ready." },
    ],
  },
  {
    id: "wind-down",
    title: "Evening wind-down",
    subtitle: "A quiet 8-minute routine to help your body shift out of work mode.",
    category: "wind-down",
    minutes: 8,
    level: "beginner",
    color: "#4f46e5",
    softColor: "#e6e4ff",
    safety: ROUTINE_SAFETY,
    steps: [
      { label: "Dim the room", seconds: 25, cue: "Lower the lights if you can. Put your phone on silent." },
      { label: "Cat-cow", seconds: 60, cue: "On all fours, alternate rounding and arching your back slowly." },
      { label: "Child's pose", seconds: 75, cue: "Sit back toward your heels and let your forehead rest down." },
      { label: "Legs up the wall", seconds: 90, cue: "Lie on your back with legs resting up a wall. Keep it comfortable." },
      { label: "Slow exhale", seconds: 90, cue: "Inhale for 4, exhale for 6. Let each exhale be easy." },
      { label: "Three good things", seconds: 60, cue: "Think of three small things that went okay today." },
      { label: "Stillness", seconds: 60, cue: "Stay still and let your breath return to normal." },
    ],
  },
];

export function getRoutine(id: string) {
  return ROUTINE_LIBRARY.find((routine) => routine.id === id);
}

export function routineDuration(routine: Routine) {
  return routine.steps.reduce((total, step) => total + step.seconds, 0);
}
