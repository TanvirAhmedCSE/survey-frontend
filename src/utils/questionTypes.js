export const TYPE_META = {
  text: { title: 'Short answer', icon: 'type', hint: 'A one-line answer' },
  paragraph: { title: 'Paragraph', icon: 'alignLeft', hint: 'A long answer' },
  mcq: { title: 'Multiple choice', icon: 'list', hint: 'Pick one answer' },
  checkbox: { title: 'Checkboxes', icon: 'checkSquare', hint: 'Pick several answers' },
  dropdown: { title: 'Dropdown', icon: 'chevronDown', hint: 'Pick one from a menu' },
  rating: { title: 'Star rating', icon: 'star', hint: 'A score from 1 to 5' },
  scale: { title: 'Linear scale', icon: 'sliders', hint: 'A number scale, e.g. 1 to 10' },
  date: { title: 'Date', icon: 'calendar', hint: 'Pick a date' },
  time: { title: 'Time', icon: 'clock', hint: 'Pick a time' },
  file: { title: 'File upload', icon: 'upload', hint: 'Images, PDF, documents' },
};

export const CHOICE_TYPES = ['mcq', 'checkbox', 'dropdown'];
export const ACCEPT = '.jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.txt';
export const MAX_MB = 5;
export const MAX_IMAGES = 3;