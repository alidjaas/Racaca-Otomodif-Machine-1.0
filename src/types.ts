
export enum Tab {
  Home = 'Beranda',
  Main = 'Menu Utama',
  Disclaimer = 'Disclaimer',
}

export interface GeneratedImage {
  id: string;
  src: string;
  promptStyle: string;
}

export enum ModificationType {
  None = 'None',
  ReplacePart = 'ganti part',
  AddAccessory = 'tambah variasi',
  RemovePart = 'hilangkan part',
  Repaint = 're-cat / re-brush / re-paint',
}