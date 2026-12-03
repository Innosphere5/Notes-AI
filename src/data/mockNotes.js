export const ASSETS = {
  logoSource: require('../../assets/notesai-logo.png'),
  headerBannerSource: require('../../assets/notesai-header.png'),
  profileUri:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAjSkciIme7SmtKOZU3GcpgLH64B19UKW5VqpuTFsfbV1Dy9OUihyQrDCHRyXVKj5e_S14XNaB0PwOk9OgD9N4UK_zr58IAzqMV0Sw0EL1LDDeQ7wvzf2ONtXdbHqAmOCPnT8mdT58nCoNsYWUMBK1Zrwwyg0WiP886eDJVznJbsrUNp3xvZineeozNRyLQfjdLxhbtNtti5wrLwciAbhmHmhqY8FEUiwBeIfFeMg8',
};

export const HANDWRITING_STYLES = [
  {
    id: 'neat',
    title: '1. Neat (Standard)',
    fontLabel: 'Kalam Script',
    fontFamily: 'Kalam_400Regular',
    fontBoldFamily: 'Kalam_700Bold',
    fontSize: 17,
    sample:
      '"A function is a block of code that runs only when called. It makes programs structured."',
  },
  {
    id: 'rounded',
    title: '2. Rounded Print',
    fontLabel: 'Patrick Hand',
    fontFamily: 'PatrickHand_400Regular',
    fontBoldFamily: 'PatrickHand_400Regular',
    fontSize: 18,
    sample:
      'int sum(int a, int b) { return a + b; } // Pure modular arithmetic',
  },
  {
    id: 'quick',
    title: '3. Quick Lecture Cursive',
    fontLabel: 'Caveat Script',
    fontFamily: 'Caveat_600SemiBold',
    fontBoldFamily: 'Caveat_600SemiBold',
    fontSize: 21,
    sample:
      'Remember: prototype declarations must precede main() execution sequence.',
  },
];

export const PAPER_TYPES = [
  {
    id: 'ruled',
    title: 'Ruled Register',
    subtitle: 'With red margin',
  },
  {
    id: 'plain',
    title: 'Plain Sheet',
    subtitle: 'Drawing / clean',
  },
  {
    id: 'grid',
    title: 'Square Grid',
    subtitle: 'Maths / Graph',
  },
];

export const INK_OPTIONS = [
  {
    id: 'blue',
    title: 'Blue-black ink',
    subtitle: 'Reynolds / Cello',
    color: '#1F3A8A',
  },
  {
    id: 'black',
    title: 'Classic black',
    subtitle: 'Document archival',
    color: '#1E2430',
  },
];

export const DENSITY_MODES = [
  {
    id: 'full',
    label: 'Full notes',
    description: 'Every blackboard equation and paragraph preserved verbatim.',
  },
  {
    id: 'summary',
    label: 'Summary',
    description: 'Concise lecture revision notes with highlighted formulas.',
  },
  {
    id: 'qa',
    label: 'Q&A Sheet',
    description: 'Class test prep format: Key points, definitions & code.',
  },
];
