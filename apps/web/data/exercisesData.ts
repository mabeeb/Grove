export interface Exercise {
  id: string;
  name: string;
  primaryArea: string;
  equipment: string[];
  level: string;
  description: string;
  steps: string[];
  breathing: string;
  commonMistakes: string[];
  easierOption?: string;
  harderOption?: string;
}

export const EXERCISE_LIBRARY: Exercise[] = [
  {
    id: 'chair_squat',
    name: 'Chair Squat',
    primaryArea: 'Thighs & Glutes',
    equipment: ['sturdy_chair'],
    level: 'Beginner / Gentle',
    description: 'A fundamental lower-body movement that builds leg strength safely using a chair for support and depth control.',
    steps: [
      'Stand tall with your feet shoulder-width apart in front of a sturdy chair.',
      'Hinge at your hips and bend your knees, lowering your hips back and down.',
      'Lightly touch the chair seat with your hips without fully sitting down.',
      'Push through your heels to return to a standing position.'
    ],
    breathing: 'Inhale as you lower down; exhale forcefully as you push up.',
    commonMistakes: [
      'Letting your knees cave inward as you rise.',
      'Slumping your chest forward instead of keeping your torso upright.'
    ],
    easierOption: 'Sit down fully on the chair on each repetition, pause, then stand back up.',
    harderOption: 'Perform without touching the chair, lowering slightly deeper.'
  },
  {
    id: 'wall_push_up',
    name: 'Wall Push-up',
    primaryArea: 'Chest & Shoulders',
    equipment: ['wall'],
    level: 'Beginner / Gentle',
    description: 'An upper-body strengthening exercise that reduces load on the wrists and shoulders while targeting the chest, shoulders, and arms.',
    steps: [
      'Stand facing a wall at arm\'s length, placing your palms flat against the wall at shoulder height.',
      'Keep your body in a straight line from your head to your heels.',
      'Bend your elbows to lower your chest toward the wall in a controlled motion.',
      'Push back to the starting position.'
    ],
    breathing: 'Inhale as you bend your elbows toward the wall; exhale as you push back.',
    commonMistakes: [
      'Flaring your elbows straight out to the sides instead of keeping them at a 45-degree angle.',
      'Arching your lower back.'
    ],
    easierOption: 'Step your feet closer to the wall to decrease the angle and resistance.',
    harderOption: 'Move your feet further back from the wall to increase resistance.'
  },
  {
    id: 'glute_bridge',
    name: 'Glute Bridge',
    primaryArea: 'Glutes & Lower Back',
    equipment: ['none'],
    level: 'All Levels',
    description: 'A powerful core and posterior chain exercise that strengthens the glutes and hamstrings without requiring equipment.',
    steps: [
      'Lie on your back with your knees bent and feet flat on the floor, hip-width apart.',
      'Keep your arms resting flat by your sides.',
      'Press through your heels and squeeze your glutes to lift your hips toward the ceiling until your body forms a straight line from shoulders to knees.',
      'Lower your hips back down with control.'
    ],
    breathing: 'Exhale as you lift your hips; inhale as you lower them.',
    commonMistakes: [
      'Hyperextending your lower back at the top instead of driving through the glutes.',
      'Pushing through your toes instead of your heels.'
    ],
    easierOption: 'Keep your range of motion smaller, lifting your hips halfway.',
    harderOption: 'Hold the top position for 3 seconds on each repetition.'
  },
  {
    id: 'march_in_place',
    name: 'March in Place',
    primaryArea: 'Cardio & Stamina',
    equipment: ['none'],
    level: 'Gentle',
    description: 'A low-impact warm-up and cardiovascular movement to elevate heart rate safely.',
    steps: [
      'Stand tall with your feet hip-width apart.',
      'Lift your right knee toward your chest while swinging your opposite arm.',
      'Lower your right foot and immediately lift your left knee.',
      'Continue alternating in a steady, controlled rhythm.'
    ],
    breathing: 'Breathe naturally and steadily throughout the movement.',
    commonMistakes: [
      'Lifting knees too high if balance is unstable (hold a wall or chair for support).',
      'Holding your breath.'
    ],
    easierOption: 'Perform a seated march while sitting upright in a sturdy chair.',
    harderOption: 'Increase your speed or pump your arms more actively.'
  }
];
