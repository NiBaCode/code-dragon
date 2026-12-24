// LOGO AS A SOLID OBJECT: porcelain and gold, paper, or flowers. Sizes in pixels of the 1080 x 1920 frame, times in seconds.
export default {
  // { src: 'logo.svg' }   { src: 'logo.png', colors: { '#000000': '#1f4bff' } }   { text: 'HELLO', font: '900 Arial', color: '#1f4bff' }
  subject: { text: 'YOUR\nLOGO', font: '900 Arial', color: '#1f4bff', leading: 0.95 },
  material: 'porcelain', // 'porcelain' | 'paper' | 'flowers'
  place: { x: 540, y: 800, width: 800 }, // centre and width on the frame
  depth: 60, // thickness
  gap: null, // distance from the wall. null = 200 for porcelain (it floats), 8 for paper and flowers (they rest on it). Bigger = larger, more detached shadow
  bevel: 7, // rounded (porcelain) or cut (paper) edge
  background: null, // null = the colour that suits the material, or '#rrggbb'
  duration: 5,
  enter: { from: -0.45, to: 1.7 }, // the pieces arrive one after the other. Below 0 = the first one is already there in the first frame
  sway: 0.16, // slow turn of the finished logo, in radians
};
