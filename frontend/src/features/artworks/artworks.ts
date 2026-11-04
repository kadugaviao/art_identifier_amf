export type Artwork = {
  id: number;
  targetIndex: number;
  title: string;
  artist: string;
  story: string;
  audioUrl: string | null;
};

// shortcut: dados fixos até a etapa 3; depois vira fetch de /api/artworks.
const ARTWORKS: Artwork[] = [
  {
    id: 1,
    targetIndex: 0,
    title: 'A Grande Onda de Kanagawa',
    artist: 'Katsushika Hokusai, c. 1831',
    story:
      'A Grande Onda de Kanagawa é uma xilogravura do artista japonês Katsushika Hokusai, criada por volta de 1831. ' +
      'Ela faz parte da série Trinta e Seis Vistas do Monte Fuji. Repare no monte, pequeno ao fundo, quase engolido ' +
      'pela onda gigante que ameaça três barcos de pescadores. Hokusai tinha cerca de setenta anos quando a fez. ' +
      'Por ser uma gravura, milhares de cópias foram impressas e vendidas a preço baixo no Japão. Quando chegou à ' +
      'Europa, no século dezenove, influenciou artistas como Monet e Van Gogh. Hoje é uma das imagens mais ' +
      'reproduzidas do mundo.',
    audioUrl: '/audio/grande-onda.mp3',
  },
  {
    id: 2,
    targetIndex: 1,
    title: 'A Noite Estrelada',
    artist: 'Vincent van Gogh, 1889',
    story:
      'A Noite Estrelada foi pintada pelo holandês Vincent van Gogh em junho de 1889, quando ele estava internado ' +
      'num asilo em Saint-Rémy-de-Provence, no sul da França. A paisagem vem da vista da janela do seu quarto, mas ' +
      'a vila e o cipreste foram acrescentados de memória e imaginação. Repare nas pinceladas em espiral, que dão ' +
      'movimento ao céu, e no cipreste escuro, que parece uma chama ligando a terra ao céu. Van Gogh não ' +
      'considerava este quadro um dos seus melhores. Hoje ele está no Museu de Arte Moderna de Nova York.',
    audioUrl: '/audio/noite-estrelada.mp3',
  },
  {
    id: 3,
    targetIndex: 2,
    title: 'O Grito',
    artist: 'Edvard Munch, 1893',
    story:
      'O Grito é a obra mais conhecida do norueguês Edvard Munch. Esta versão, pintada em 1893 com óleo, têmpera ' +
      'e pastel sobre papelão, está no Museu Nacional da Noruega, em Oslo. Munch contou que caminhava ao pôr do sol quando o ' +
      'céu ficou vermelho como sangue, e ele sentiu um grito infinito atravessando a natureza. Repare que a figura ' +
      'não está gritando: ela tapa os ouvidos para não ouvir esse grito. As linhas ondulantes do céu e da paisagem ' +
      'parecem vibrar com a mesma angústia. Munch fez várias versões da cena, em pintura e em gravura.',
    audioUrl: '/audio/o-grito.mp3',
  },
];

export async function fetchArtworks(): Promise<Artwork[]> {
  return ARTWORKS;
}
