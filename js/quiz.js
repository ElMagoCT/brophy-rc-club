/* The Level 1 quiz (2026-12-04). The questions and their options, in this order; the RIGHT
   answers are only on the club API (brophy-fpv-club-api netlify/functions/rc.mjs, KEY), which
   grades a try and files Level 1 on a pass (8 of 10). Change the two together: an option's
   position is its answer index. Every question is answered in the how-to video. */
window.RC_QUIZ = [
  { id: 'q1', q: 'What do you switch on first?',
    a: ['The remote, then the car', 'The car, then the remote', 'Either order is fine'] },
  { id: 'q2', q: 'And what do you switch off first?',
    a: ['The remote', 'The car', 'Either order is fine'] },
  { id: 'q3', q: "On Level 1, the remote's knobs and switches are...",
    a: ['Locked: leave them where a mentor set them', "Yours to change once you're comfortable", 'Fine to touch, except the speed setting'] },
  { id: 'q4', q: 'You pull the trigger toward you. The car...',
    a: ['Goes forward', 'Brakes', 'Turns'] },
  { id: 'q5', q: "You're driving forward and push the trigger away from you. The car...",
    a: ['Speeds up', 'Brakes (push again once it has stopped to back up)', 'Turns left'] },
  { id: 'q6', q: 'Someone walks into the driving area. You...',
    a: ["Let go of the trigger and wait until they're clear", 'Steer around them', 'Speed up to get past first'] },
  { id: 'q7', q: 'The car stops answering the remote. First you...',
    a: ['Pull the trigger harder', 'Switch the remote off and back on', 'Let go of the trigger, then walk over and switch the car off'] },
  { id: 'q8', q: 'The car is getting slower and slower. That means...',
    a: ['The battery is done: stop, switch off and unplug it', 'Keep driving until it stops', 'Turn the speed up'] },
  { id: 'q9', q: "When you're finished driving, the battery...",
    a: ['Stays plugged in for the next driver', 'Gets unplugged from the car', 'Goes home with you to charge'] },
  { id: 'q10', q: "The car pulls to one side when you aren't steering. You...",
    a: ['Tell a mentor', 'Turn the trim knob yourself', 'Hold the wheel a little the other way'] }
];
