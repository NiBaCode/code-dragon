// LOGO IN NEON: the only file to edit for a first version. Sizes in pixels of the 1080 x 1920 frame, times in seconds.
export default {
  // the subject: a file next to this one (SVG best, or a PNG of 1000 px or more), or a word
  // { src: 'logo.svg' }   { src: 'logo.png', colors: { '#000000': '#fff4e0' } }   { text: 'HELLO', font: '700 Arial', color: '#ff2a55' }
  // { lines: 'sign.svg' } for an SVG drawn with single strokes: each stroke becomes one tube
  subject: { text: 'YOUR\nLOGO', font: '700 Arial', color: '#ff2a55', leading: 1 },
  place: { x: 540, y: 760, width: 780 }, // centre and width on the frame
  tube: 6.5, // tube radius
  core: 0.4, // how white the centre of the glass gets. Lower (0.15) = truer brand colour, higher = hotter light
  rows: 1, // tubes nested inside each shape. 1 = outline only; 2 or more fill a wide, solid logo
  gap: 30, // distance between nested tubes, centre to centre
  corner: 5, // how round the glass bends at the corners
  face: 0.05, // faint glow inside the shapes: helps a thick logo read as one piece. 0 = tubes only
  duration: 5,
  ignite: { from: 0.2, to: 1.5, order: 'left' }, // tubes strike one after the other: 'left', 'top' or 'file'
  breath: { amount: 0.05, every: 2.6 }, // slow pulse once everything is on
  wall: { brick: 1, color: [0.075, 0.07, 0.072], light: 1 }, // brick 0 = plain concrete; light = how much the tubes light the wall
  ambient: 1, // night light on the wall before the sign is on
  push: 0.012, // slow camera move towards the sign, as a fraction of the distance. 0 = still
};
