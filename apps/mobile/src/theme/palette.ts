export const modes = ['System', 'Light', 'Dark', 'Reading'] as const;
export type Mode = (typeof modes)[number];
const light = {
  ink: '#232622',
  paper: '#faf7ef',
  surface: '#ffffff',
  muted: '#676960',
  line: '#e2ded3',
  green: '#11664f',
  accent: '#ae3b12',
  hero: '#ffda80',
  hint: '#fff1c9',
  saved: '#ffddc4',
  progress: '#cfeadf',
  code: '#232622',
  dark: false,
  reading: false,
};
const dark = {
  ink: '#f8f3e9',
  paper: '#151715',
  surface: '#222521',
  muted: '#c2c5ba',
  line: '#42473e',
  green: '#89dfba',
  accent: '#ff9f70',
  hero: '#503b20',
  hint: '#42361f',
  saved: '#61351e',
  progress: '#19392f',
  code: '#101310',
  dark: true,
  reading: false,
};
const reading = {
  ink: '#42311e',
  paper: '#f3e5c6',
  surface: '#fbf1db',
  muted: '#705b40',
  line: '#cebb95',
  green: '#3f603f',
  accent: '#914019',
  hero: '#eed099',
  hint: '#f7e2ad',
  saved: '#f2cba1',
  progress: '#e1e2bd',
  code: '#382e22',
  dark: false,
  reading: true,
};
export function palette(mode: Mode, systemDark: boolean) {
  if (mode === 'Reading') return reading;
  return mode === 'Dark' || (mode === 'System' && systemDark) ? dark : light;
}
