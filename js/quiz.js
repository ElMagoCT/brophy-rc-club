/* The Level 1 quiz (2026-12-04; new questions 2026-12-06: the club's car and the three levels).
   The questions and their options, in this order; the RIGHT answers are only on the club API
   (brophy-fpv-club-api netlify/functions/rc.mjs, KEY), which grades a try and files Level 1 on a
   pass (8 of 10). Change the two together: an option's position is its answer index. Every
   question is answered in the how-to video. */
window.RC_QUIZ = [
  { id: 'q1', q: 'On Level 1, the speed dial on the remote is...',
    a: ['Set to 50% by a Level 3, and you leave it there', 'Up to you once you feel ready', 'Turned all the way up so the car can climb'] },
  { id: 'q2', q: 'What do you switch on first?',
    a: ['The car, then the remote', 'The remote, then the car', 'Either order is fine'] },
  { id: 'q3', q: 'You pull the trigger toward you. The car...',
    a: ['Brakes', 'Goes forward', 'Turns'] },
  { id: 'q4', q: "You're driving forward and push the trigger away from you. The car...",
    a: ['Brakes (push again once it has stopped to back up)', 'Speeds up', 'Turns left'] },
  { id: 'q5', q: 'What turns the front wheels when you turn the wheel on the remote?',
    a: ['The motor', 'The steering servo', 'The battery'] },
  { id: 'q6', q: 'The car is splash-resistant. That means...',
    a: ['Puddles and sprinklers are fine', "A splash won't hurt it, but keep it out of water", 'It can drive across a pool'] },
  { id: 'q7', q: 'Someone walks into the driving area. You...',
    a: ['Steer around them', "Let go of the trigger and wait until they're clear", 'Speed up to get past first'] },
  { id: 'q8', q: 'The car is getting slower and slower. That means...',
    a: ['Keep driving until it stops', 'Turn the speed up', 'The battery is low: stop, switch the car off and unplug it'] },
  { id: 'q9', q: 'A LiPo battery looks puffy or swollen. You...',
    a: ['Use it, but gently', "Don't use or charge it: give it to a Level 3", 'Press it flat and plug it in'] },
  { id: 'q10', q: 'To finish Level 2 you...',
    a: ['Show skill and responsibility (placing well in a race counts) and do a build session (a repair or rebuild)', 'Take this quiz again', 'Just ask a Level 3 to move you up'] }
];
