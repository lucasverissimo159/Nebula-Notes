import type { Note } from '../types';
import { generateId } from './id';

/**
 * Populates a brand-new install with a handful of interlinked notes, so
 * the first thing anyone sees -- including a recruiter running `npm run
 * dev` for thirty seconds -- is a working demo of search, tags, wiki-links
 * and the graph view, not an empty screen.
 */
export function createSeedNotes(): Note[] {
  const now = Date.now();

  const raw: { title: string; tags: string[]; content: string }[] = [
    {
      title: 'Bem-vindo ao Nébula',
      tags: ['guia'],
      content: `# Bem-vindo ao Nébula

Nébula é um editor de notas em Markdown com busca full-text, links bidirecionais e um grafo visual das suas ideias.

Dê uma olhada em [[Como funciona a busca]] e em [[Grafo de conexões]] para entender o que roda por trás dos panos, ou confira os [[Atalhos de teclado]] para navegar mais rápido.

Escreva \`[[Nome de outra nota]]\` em qualquer lugar do texto para criar um link — se a nota ainda não existir, um clique cria ela na hora.`,
    },
    {
      title: 'Como funciona a busca',
      tags: ['guia', 'busca'],
      content: `# Como funciona a busca

A busca (Ctrl+K) não faz uma varredura ingênua em cada nota. Ela usa um índice invertido com pontuação **TF-IDF**, a mesma ideia por trás de motores de busca de verdade.

Cada termo aponta direto para as notas que o contêm, e o placar de cada resultado combina:

- **TF** (frequência do termo): quanto mais uma palavra aparece numa nota, maior o peso — normalizado pelo tamanho da nota.
- **IDF** (frequência inversa nos documentos): palavras raras pesam mais do que palavras que aparecem em quase tudo.

Veja [[Bem-vindo ao Nébula]] para o panorama geral.`,
    },
    {
      title: 'Grafo de conexões',
      tags: ['guia', 'grafo'],
      content: `# Grafo de conexões

Toda vez que uma nota linka outra com \`[[colchetes duplos]]\`, essa conexão vira uma aresta no grafo.

O layout é calculado por uma simulação de forças rodando no navegador: notas se repelem como cargas elétricas, links agem como molas puxando os dois lados, e tudo se estabiliza sozinho a cada quadro de animação. Arraste uma nota no grafo para sentir a física reagir.

Relacionado: [[Bem-vindo ao Nébula]], [[Como funciona a busca]].`,
    },
    {
      title: 'Atalhos de teclado',
      tags: ['guia'],
      content: `# Atalhos de teclado

- **Ctrl/Cmd + K** — abrir a paleta de comandos
- **Ctrl/Cmd + N** — nova nota
- **Ctrl/Cmd + G** — abrir o grafo
- **Ctrl/Cmd + Shift + L** — alternar tema claro/escuro
- **Esc** — fechar qualquer painel aberto

Volte para [[Bem-vindo ao Nébula]] quando quiser.`,
    },
    {
      title: 'Ideias de projeto',
      tags: ['pessoal', 'ideias'],
      content: `# Ideias de projeto

Uma nota sem nenhum link — só para mostrar que o filtro por tag e uma nota isolada também funcionam normalmente.

- Estudar mais sobre simulações de força
- Testar um layout Barnes-Hut para grafos maiores
- Exportar o grafo como imagem`,
    },
  ];

  return raw.map(note => ({
    id: generateId(),
    title: note.title,
    tags: note.tags,
    content: note.content,
    createdAt: now,
    updatedAt: now,
  }));
}
