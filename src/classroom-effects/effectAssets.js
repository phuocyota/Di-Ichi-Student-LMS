import garden from './backgrounds/garden.svg';
import hills from './backgrounds/hills.svg';
import orbit from './backgrounds/orbit.svg';
import sea from './backgrounds/sea.svg';
import bunny from './stickers/bunny.svg';
import cat from './stickers/cat.svg';
import hearts from './stickers/hearts.svg';
import crown from './stickers/crown.svg';
import cheeks from './stickers/cheeks.svg';
import bow from './stickers/bow.svg';
import stars from './stickers/stars.svg';

export const backgrounds = {
  garden: { title: 'Khu vườn', url: garden },
  hills: { title: 'Đồi xanh', url: hills },
  orbit: { title: 'Bầu trời sao', url: orbit },
  sea: { title: 'Biển lúc hoàng hôn', url: sea },
};

export const stickers = {
  bunny: { title: 'Tai thỏ', url: bunny, anchor: 10, width: 1.1, offset: -0.29 },
  cat: { title: 'Tai mèo', url: cat, anchor: 10, width: 1.22, offset: -0.21 },
  hearts: { title: 'Kính tim', url: hearts, anchor: 168, width: 0.98, offset: 0 },
  crown: { title: 'Vương miện', url: crown, anchor: 10, width: 0.77, offset: -0.18 },
  cheeks: { title: 'Má hồng', url: cheeks, anchor: 2, width: 0.94, offset: 0.01 },
  bow: { title: 'Nơ', url: bow, anchor: 152, width: 0.76, offset: 0.12 },
  stars: { title: 'Sao', url: stars, anchor: 168, width: 1.52, offset: -0.08 },
};
