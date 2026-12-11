





export const INK = '#14112a';
export const CLOUD = '#fffaf2';
export const CANDY = '#ff4f86';
export const LEMON = '#ffcf3a';
export const TANGERINE = '#ff8a3d';
export const WELL = '#0d2670';
export const WELL_LINE = '#1d3d96';
export const FRAME = '#14112a';
export const FRAME_LIGHT = '#ffffff';
export const FRAME_SHADE = '#7fa2ff';
export const STONE_FILL = '#6a6f78';








export const WELL_THEMES = Object.freeze({
  cloud: Object.freeze({ well: '#0a1d5c', line: '#1b3790', shade: '#7fa2ff', light: '#ffffff' }), 
  harbour: Object.freeze({ well: '#03262c', line: '#0f4a52', shade: '#5fe0cf', light: '#effffc' }), 
  grove: Object.freeze({ well: '#2a0f3d', line: '#4a2466', shade: '#d6a0ff', light: '#fbf1ff' }), 
  globe: Object.freeze({ well: '#082546', line: '#1d4a78', shade: '#c4ecff', light: '#f4fcff' }), 
  fair: Object.freeze({ well: '#141646', line: '#2d2f72', shade: '#ffcf3a', light: '#fff6e0' }), 
});


export const wellTheme = (id) => WELL_THEMES[id] ?? WELL_THEMES.cloud;
export const STONE_EDGE = '#2f3238';

export const ROUNDED = "'Nunito', 'Varela Round', 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";


export const GEM = Object.freeze({
  1: { fill: '#de4630', edge: '#6e150b', mark: 'circle' },
  2: { fill: '#3a8fd8', edge: '#0d3560', mark: 'diamond' },
  3: { fill: '#3aa86c', edge: '#0d4a2b', mark: 'bar' },
  4: { fill: '#efb23c', edge: '#70480a', mark: 'cross' },
});
