import throat from '../assets/media/maya-throat.svg';
import neck from '../assets/media/maya-neck.svg';
import feet from '../assets/media/maya-feet.svg';

export const mayaViews = [
  {
    title: 'Inspect tonsils and uvula',
    area: 'throat',
    src: throat,
    alt: 'Both tonsils are enlarged and red with patches of white exudate. The uvula hangs in the middle.',
    caption: 'Simulated view of Maya’s throat. Zoom in to compare both sides.',
  },
  {
    title: 'Palpate neck nodes',
    area: 'neck',
    src: neck,
    alt: 'Front of the neck with palpation sites marked below the jaw on both sides.',
    caption: 'On palpation, the nodes below the jaw feel enlarged on both sides. Maya says both sides hurt.',
  },
  {
    title: 'Inspect feet',
    area: 'feet',
    extraMinutes: 1,
    src: feet,
    alt: 'Top view of both feet with intact skin and no visible swelling or rash.',
    caption: 'Simulated view of Maya’s feet.',
  },
];
