import type { Difficulty, Exercise, Muscle, Tracking, WorkoutCategory } from "./types";

/**
 * The built-in exercise library. Reference content (names, muscles, cues), not user data.
 * Ids are stable slugs prefixed "lib:" so logged sets keep pointing at the right movement.
 * Users add their own exercises to the `exercises` table (uuid ids).
 */

type Row = [name: string, primary: Muscle, secondary: Muscle[], equipment: string, difficulty: Difficulty, tracking: Tracking, instructions: string];

const ROWS: Row[] = [
  // Chest
  ["Barbell Bench Press", "chest", ["shoulders", "arms"], "Barbell, bench", "intermediate", "weight_reps", "Lie on the bench with eyes under the bar. Grip slightly wider than shoulders, lower the bar to mid-chest with elbows about 45°, then press back up over the shoulders."],
  ["Dumbbell Bench Press", "chest", ["shoulders", "arms"], "Dumbbells, bench", "beginner", "weight_reps", "Press the dumbbells up from chest level until the arms are straight, then lower under control until the elbows sit just below the bench."],
  ["Incline Dumbbell Press", "chest", ["shoulders", "arms"], "Dumbbells, incline bench", "intermediate", "weight_reps", "Set the bench to 30–45°. Press the dumbbells up and slightly together, then lower to upper-chest level."],
  ["Push-Up", "chest", ["shoulders", "arms", "core"], "Bodyweight", "beginner", "reps", "Hands under shoulders, body in a straight line. Lower your chest to just above the floor, then push back up. Elevate your hands to make it easier."],
  ["Cable Fly", "chest", ["shoulders"], "Cable machine", "intermediate", "weight_reps", "With a slight bend in the elbows, bring the handles together in front of the chest in a wide arc, then return slowly."],
  ["Dip", "chest", ["arms", "shoulders"], "Parallel bars", "intermediate", "reps", "Support yourself on the bars, lean slightly forward and lower until the shoulders are just below the elbows, then press up."],
  // Back
  ["Deadlift", "back", ["legs", "glutes", "core"], "Barbell", "advanced", "weight_reps", "Bar over mid-foot. Hinge to grip it, flatten your back, brace, then push the floor away and stand tall. Lower by hinging at the hips first."],
  ["Pull-Up", "back", ["arms", "shoulders"], "Pull-up bar", "intermediate", "reps", "Hang with an overhand grip, pull your chest toward the bar by driving the elbows down, then lower to a full hang."],
  ["Lat Pulldown", "back", ["arms"], "Cable machine", "beginner", "weight_reps", "Pull the bar to your upper chest while keeping the torso tall, then let it rise under control."],
  ["Barbell Row", "back", ["arms", "core"], "Barbell", "intermediate", "weight_reps", "Hinge to about 45°, pull the bar to your lower ribs, squeeze the shoulder blades, then lower."],
  ["Seated Cable Row", "back", ["arms"], "Cable machine", "beginner", "weight_reps", "Sit tall, pull the handle to your stomach leading with the elbows, then extend the arms slowly."],
  ["One-Arm Dumbbell Row", "back", ["arms"], "Dumbbell, bench", "beginner", "weight_reps", "Brace one hand on a bench, row the dumbbell toward your hip, then lower to a full stretch."],
  ["Inverted Row", "back", ["arms", "core"], "Bar or rings", "beginner", "reps", "Hang under a bar with a straight body, pull your chest to the bar, then lower. Walk your feet back to make it harder."],
  // Shoulders
  ["Overhead Press", "shoulders", ["arms", "core"], "Barbell", "intermediate", "weight_reps", "Start with the bar at the collarbone. Brace and press straight up, moving your head back then through as the bar passes."],
  ["Dumbbell Shoulder Press", "shoulders", ["arms"], "Dumbbells", "beginner", "weight_reps", "Press the dumbbells from shoulder height to overhead, then lower until the elbows are just below the shoulders."],
  ["Lateral Raise", "shoulders", [], "Dumbbells", "beginner", "weight_reps", "With a slight elbow bend, raise the dumbbells out to the sides until the arms are parallel to the floor."],
  ["Face Pull", "shoulders", ["back"], "Cable machine, rope", "beginner", "weight_reps", "Pull the rope toward your face, separating the ends, with elbows high. Pause, then return."],
  // Arms
  ["Barbell Curl", "arms", [], "Barbell", "beginner", "weight_reps", "Keep the elbows by your sides and curl the bar to shoulder height, then lower slowly."],
  ["Dumbbell Curl", "arms", [], "Dumbbells", "beginner", "weight_reps", "Curl the dumbbells, turning the palms up as they rise, then lower under control."],
  ["Hammer Curl", "arms", [], "Dumbbells", "beginner", "weight_reps", "Palms facing each other, curl the dumbbells up and lower them slowly."],
  ["Triceps Pushdown", "arms", [], "Cable machine", "beginner", "weight_reps", "Elbows pinned to your sides, push the bar or rope down until the arms are straight, then let it rise."],
  ["Overhead Triceps Extension", "arms", [], "Dumbbell", "beginner", "weight_reps", "Hold one dumbbell overhead with both hands, lower it behind your head by bending the elbows, then extend."],
  ["Close-Grip Bench Press", "arms", ["chest", "shoulders"], "Barbell, bench", "intermediate", "weight_reps", "Grip about shoulder width, lower the bar to the lower chest with elbows tucked, then press."],
  // Legs
  ["Back Squat", "legs", ["glutes", "core"], "Barbell, rack", "intermediate", "weight_reps", "Bar on the upper back, feet about shoulder width. Sit down and back until the hips are at or below the knees, then stand up."],
  ["Front Squat", "legs", ["glutes", "core"], "Barbell, rack", "advanced", "weight_reps", "Bar on the front of the shoulders with elbows high. Squat down keeping the torso upright, then stand."],
  ["Goblet Squat", "legs", ["glutes", "core"], "Dumbbell or kettlebell", "beginner", "weight_reps", "Hold the weight at your chest, squat between your knees, keep the chest up, then stand."],
  ["Bodyweight Squat", "legs", ["glutes"], "Bodyweight", "beginner", "reps", "Feet shoulder width, sit down and back as low as is comfortable, then stand tall."],
  ["Leg Press", "legs", ["glutes"], "Leg press machine", "beginner", "weight_reps", "Lower the platform until the knees are around 90°, then press without locking the knees hard."],
  ["Walking Lunge", "legs", ["glutes", "core"], "Bodyweight or dumbbells", "beginner", "reps", "Step forward and lower until both knees are about 90°, then step through into the next lunge."],
  ["Bulgarian Split Squat", "legs", ["glutes"], "Dumbbells, bench", "intermediate", "weight_reps", "Rear foot on a bench, lower straight down on the front leg, then drive back up. Reps are per leg."],
  ["Leg Curl", "legs", [], "Machine", "beginner", "weight_reps", "Curl the pad toward your glutes, pause, then lower slowly."],
  ["Leg Extension", "legs", [], "Machine", "beginner", "weight_reps", "Extend the knees until the legs are straight, pause, then lower slowly."],
  ["Calf Raise", "legs", [], "Bodyweight or machine", "beginner", "reps", "Rise onto the balls of your feet, pause at the top, then lower into a stretch."],
  // Glutes
  ["Romanian Deadlift", "glutes", ["legs", "back"], "Barbell or dumbbells", "intermediate", "weight_reps", "Soft knees, hinge at the hips and slide the weight down your thighs until you feel the hamstrings stretch, then drive the hips forward."],
  ["Hip Thrust", "glutes", ["legs"], "Barbell, bench", "intermediate", "weight_reps", "Upper back on a bench, bar over the hips. Drive the hips up until your body is straight from shoulders to knees, then lower."],
  ["Glute Bridge", "glutes", ["legs", "core"], "Bodyweight", "beginner", "reps", "Lie on your back with knees bent, press through your heels to lift the hips, squeeze, then lower."],
  ["Kettlebell Swing", "glutes", ["legs", "back", "core"], "Kettlebell", "intermediate", "reps", "Hinge to hike the bell back, then snap the hips forward so it floats to chest height. The arms only guide it."],
  // Core
  ["Plank", "core", ["shoulders"], "Bodyweight", "beginner", "duration", "Forearms under shoulders, body in a straight line. Brace your stomach and hold without letting the hips sag."],
  ["Side Plank", "core", ["shoulders"], "Bodyweight", "beginner", "duration", "On one forearm with feet stacked, lift the hips into a straight line and hold. Time is per side."],
  ["Dead Bug", "core", [], "Bodyweight", "beginner", "reps", "On your back with arms and knees up, lower the opposite arm and leg toward the floor while keeping your lower back down, then switch."],
  ["Hanging Knee Raise", "core", ["arms"], "Pull-up bar", "intermediate", "reps", "Hang from a bar and lift your knees toward your chest without swinging, then lower slowly."],
  ["Cable Crunch", "core", [], "Cable machine, rope", "intermediate", "weight_reps", "Kneel facing the cable, hold the rope by your head and crunch down by curling the spine."],
  ["Russian Twist", "core", [], "Bodyweight or weight", "beginner", "reps", "Sit leaning back with feet up or down and rotate your torso side to side. Each side counts as one rep."],
  // Full body / conditioning
  ["Burpee", "full_body", ["chest", "legs", "core"], "Bodyweight", "intermediate", "reps", "Squat, kick the feet back to a plank, return the feet, then jump up. Add a push-up if you like."],
  ["Thruster", "full_body", ["legs", "shoulders"], "Barbell or dumbbells", "intermediate", "weight_reps", "Front squat, then use the drive out of the bottom to press the weight overhead in one movement."],
  ["Clean and Press", "full_body", ["legs", "back", "shoulders"], "Barbell or dumbbells", "advanced", "weight_reps", "Pull the weight from the floor to the shoulders, then press it overhead. Reset each rep."],
  ["Farmer's Carry", "full_body", ["arms", "core"], "Dumbbells or kettlebells", "beginner", "distance", "Hold heavy weights at your sides, stand tall and walk with short, steady steps."],
  ["Mountain Climber", "full_body", ["core", "shoulders"], "Bodyweight", "beginner", "duration", "From a high plank, drive the knees toward the chest one at a time at a steady pace."],
  ["Jump Rope", "full_body", ["legs"], "Jump rope", "beginner", "duration", "Small, quick hops on the balls of your feet, turning the rope from the wrists."],
  ["Rowing Machine", "full_body", ["back", "legs", "arms"], "Rower", "beginner", "distance", "Push with the legs, then lean back slightly and pull the handle to your ribs. Return in reverse order."],
  // Cardio and recovery
  ["Run", "legs", ["full_body"], "None", "beginner", "distance", "Easy runs should feel conversational. Build distance gradually."],
  ["Walk", "legs", [], "None", "beginner", "distance", "A brisk walk counts. Stand tall and let your arms swing."],
  ["Bike", "legs", ["glutes"], "Bike or stationary bike", "beginner", "distance", "Set the saddle so the knee is slightly bent at the bottom of each pedal stroke."],
  ["Swim", "full_body", ["back", "shoulders"], "Pool", "intermediate", "distance", "Log the total distance swum. Rest at the wall as needed."],
  ["Hip Flexor Stretch", "legs", ["glutes"], "Bodyweight", "beginner", "duration", "Half-kneeling, tuck the pelvis and shift forward until you feel the front of the hip stretch. Time is per side."],
  ["Cat-Cow", "back", ["core"], "Bodyweight", "beginner", "reps", "On hands and knees, slowly round the spine up, then let it sink while lifting the chest."],
  ["World's Greatest Stretch", "full_body", ["legs", "back"], "Bodyweight", "beginner", "reps", "From a lunge, place the inside hand down and rotate the other arm to the ceiling. Alternate sides."],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const LIBRARY: Exercise[] = ROWS.map(([name, primary, secondary, equipment, difficulty, tracking, instructions]) => ({
  id: `lib:${slug(name)}`,
  user_id: null,
  name,
  primary_muscle: primary,
  secondary_muscles: secondary,
  equipment,
  difficulty,
  tracking,
  instructions,
  media_url: null,
}));

export const MUSCLES: { key: Muscle; label: string }[] = [
  { key: "chest", label: "Chest" },
  { key: "back", label: "Back" },
  { key: "shoulders", label: "Shoulders" },
  { key: "arms", label: "Arms" },
  { key: "legs", label: "Legs" },
  { key: "glutes", label: "Glutes" },
  { key: "core", label: "Core" },
  { key: "full_body", label: "Full body" },
];

export const muscleLabel = (m: Muscle | null | undefined) => MUSCLES.find((x) => x.key === m)?.label ?? "—";

export const CATEGORIES: { key: WorkoutCategory; label: string; timed: boolean }[] = [
  { key: "strength", label: "Strength training", timed: false },
  { key: "bodyweight", label: "Bodyweight training", timed: false },
  { key: "running", label: "Running", timed: true },
  { key: "walking", label: "Walking", timed: true },
  { key: "cycling", label: "Cycling", timed: true },
  { key: "swimming", label: "Swimming", timed: true },
  { key: "mobility", label: "Mobility", timed: true },
  { key: "yoga", label: "Yoga", timed: true },
  { key: "sports", label: "Sports", timed: true },
  { key: "conditioning", label: "Conditioning", timed: false },
  { key: "custom", label: "Custom activity", timed: true },
];

export const categoryLabel = (c: WorkoutCategory) => CATEGORIES.find((x) => x.key === c)?.label ?? "Workout";

export const TRACKING_LABEL: Record<Tracking, string> = {
  weight_reps: "Weight × reps",
  reps: "Reps",
  duration: "Time",
  distance: "Distance",
};

export function findExercise(id: string, custom: Exercise[]): Exercise | undefined {
  return id.startsWith("lib:") ? LIBRARY.find((e) => e.id === id) : custom.find((e) => e.id === id);
}
