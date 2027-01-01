export const MOTIVATIONAL_QUOTES = [
  { text: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln' },
  { text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', author: 'Will Durant' },
  { text: 'Hard choices, easy life. Easy choices, hard life.', author: 'Jerzy Gregorek' },
  { text: 'The pain of discipline weighs ounces. The pain of regret weighs tons.', author: 'Jim Rohn' },
  { text: 'You do not rise to the level of your goals. You fall to the level of your systems.', author: 'James Clear' },
  { text: 'Conquer yourself rather than the world.', author: 'René Descartes' },
  { text: 'Sweat saves blood. Discipline saves regret. Execute today.', author: 'Command Doctrine' },
  { text: 'No one is coming to save you. Build the version of yourself you respect.', author: '2027 Hard Challenge' },
  { text: 'Motivation gets you started. Habit keeps you unstoppable at 9:30 PM.', author: '2027 Hard Challenge' },
  { text: 'A year from now you will wish you had started today. Today is Day 1.', author: 'Karen Lamb' },
  { text: 'Small daily improvements over 365 days produce unbreakable momentum.', author: 'Command Doctrine' },
  { text: 'Control the controllables: your food, your effort, your water, your mind.', author: 'Stoic Protocol' },
  { text: 'How you do one thing is how you do everything. Lock in the standard.', author: 'Command Doctrine' },
  { text: 'When your body says quit, your discipline begins speaking.', author: '2027 Hard Challenge' },
  { text: 'Consistency beats intensity when intensity fades on Day 12.', author: 'Command Doctrine' },
];

export function getQuoteForDay(dayNumber = 1, offset = 0) {
  const idx = Math.abs((dayNumber - 1 + offset) % MOTIVATIONAL_QUOTES.length);
  return MOTIVATIONAL_QUOTES[idx];
}
