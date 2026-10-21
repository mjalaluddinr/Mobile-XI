import type { ImageSourcePropType } from 'react-native';

export type Message = {
  id: string;
  text: string;
  time: string;
  from: 'me' | 'them';
  read?: boolean;
};

export type Chat = {
  id: string;
  name: string;
  isGroup?: boolean;
  color: string;
  time: string;
  lastMessage: string;
  unread: number;
  online?: string;
  messages: Message[];
};

export type StatusItem = {
  id: string;
  image?: ImageSourcePropType;
  text?: string;
  bg?: string;
  caption?: string;
};

export type StatusUser = {
  id: string;
  name: string;
  time: string;
  color: string;
  seen: boolean;
  items: StatusItem[];
};

export type Contact = {
  id: string;
  name: string;
  color: string;
  subtitle: string;
  you?: boolean;
};

export const chats: Chat[] = [
  {
    id: 'udin',
    name: 'Udin',
    color: '#00A884',
    time: '09.42',
    lastMessage: 'Iya, makasih banyak bro 🙏',
    unread: 1,
    online: 'online',
    messages: [
      { id: 'u1', text: 'Halo Udin, gimana tugas PBO nya?', time: '09.30', from: 'me', read: true },
      { id: 'u2', text: 'Udah selesai kok, tinggal dirapikan aja', time: '09.31', from: 'them' },
      { id: 'u3', text: 'Wih cepet banget 😂', time: '09.32', from: 'me', read: true },
      { id: 'u4', text: 'Haha iya, semalam begadang', time: '09.33', from: 'them' },
      { id: 'u5', text: 'Btw besok kumpul jam berapa?', time: '09.40', from: 'me', read: true },
      { id: 'u6', text: 'Katanya jam 7 pagi di lab', time: '09.41', from: 'them' },
      { id: 'u7', text: 'Oke deh, nanti aku kabarin lagi', time: '09.42', from: 'me', read: true },
      { id: 'u8', text: 'Iya, makasih banyak bro 🙏', time: '09.42', from: 'them' },
    ],
  },
  {
    id: 'jalal',
    name: 'Jalal',
    color: '#53BDEB',
    time: '08.15',
    lastMessage: 'Oke siap, nanti aku ke ruang 3',
    unread: 1,
    messages: [
      { id: 'j1', text: 'Selamat pagi Jalal ☀️', time: '07.55', from: 'me', read: true },
      { id: 'j2', text: 'Pagi bro', time: '07.56', from: 'them' },
      { id: 'j3', text: 'Praktikum minggu ini dipindah ke ruang 3', time: '08.01', from: 'them' },
      { id: 'j4', text: 'Oh gitu, siap dicatat 📝', time: '08.03', from: 'me', read: true },
      { id: 'j5', text: 'Jangan lupa tugas PBO dikumpulkan besok!', time: '08.10', from: 'them' },
      { id: 'j6', text: 'Sip, udah beres kok', time: '08.12', from: 'me', read: true },
      { id: 'j7', text: 'Oke siap, nanti aku ke ruang 3', time: '08.15', from: 'them' },
    ],
  },
  {
    id: 'noname',
    name: 'NoName',
    color: '#7F66FF',
    time: '19.25',
    lastMessage: 'Oke siap, makasih infonya',
    unread: 0,
    messages: [
      { id: 'n1', text: 'Halo, ini nomor siapa ya?', time: '19.20', from: 'them' },
      { id: 'n2', text: 'Oh pantes, kirain siapa 😅', time: '19.22', from: 'me', read: true },
      { id: 'n3', text: 'Salah simpan kayaknya', time: '19.23', from: 'them' },
      { id: 'n4', text: 'Gapapa, nanti aku hapus ya', time: '19.24', from: 'me', read: true },
      { id: 'n5', text: 'Oke siap, makasih infonya', time: '19.25', from: 'them' },
    ],
  },
];

export const statuses: StatusUser[] = [
  {
    id: 'jalaluddin',
    name: 'Jalaluddin',
    time: '25 menit lalu',
    color: '#E542A3',
    seen: false,
    items: [
      { id: 'js1', image: require('@/assets/images/kucing.jpg'), caption: 'Gemoy banget hari ini 🐱' },
      { id: 'js2', image: require('@/assets/images/tutorial-web.png') },
    ],
  },
  {
    id: 'jalal',
    name: 'Jalal',
    time: '1 jam lalu',
    color: '#53BDEB',
    seen: true,
    items: [
      {
        id: 'jl1',
        text: 'Day 2 belajar mobile membuat tampilan wa',
        bg: '#0FA47F',
        caption: 'Day 2 belajar mobile membuat tampilan wa',
      },
    ],
  },
];

export const contacts: Contact[] = [
  { id: 'me', name: '@Jalaluddin25 (You)', color: '#7A5C3E', subtitle: 'Message yourself', you: true },
  { id: 'udin', name: 'Udin', color: '#00A884', subtitle: 'online' },
  { id: 'jalal', name: 'Jalal', color: '#53BDEB', subtitle: 'Belajar mobile bareng 🚀' },
  { id: 'noname', name: 'NoName', color: '#7F66FF', subtitle: 'Hey there! I am using WhatsApp.' },
];
