export interface MayaViewMeta {
  title: string;
  area: string;
  extraMinutes?: number;
  alt: string;
  caption: string;
}

export const mayaViews: MayaViewMeta[] = [
  {
    title: 'Inspect tonsils and uvula',
    area: 'throat',
    alt: 'Both tonsils are enlarged and red with patches of white exudate. The uvula hangs in the middle.',
    caption: 'Clinical exam photo of Maya’s throat. Zoom in to compare both sides.',
  },
  {
    title: 'Palpate neck nodes',
    area: 'neck',
    alt: 'Front of the neck below the jaw on both sides for cervical lymph node assessment.',
    caption: 'On palpation, the nodes below the jaw feel enlarged on both sides. Maya says both sides hurt.',
  },
  {
    title: 'Inspect feet',
    area: 'feet',
    extraMinutes: 1,
    alt: 'Top view of both feet with intact skin and no visible swelling or rash.',
    caption: 'Clinical exam photo of Maya’s feet.',
  },
];
