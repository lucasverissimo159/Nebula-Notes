# 🌌 Nébula — connected notes

Markdown note editor with **full-text search**, **bidirectional links**, and an animated **connection graph** — with the search engine and the graph's physical simulation written from scratch, without ready-made libraries.

It's not another to-do list clone. It's a day-to-day app (anyone understands "connected notes" in 5 seconds) with real technical depth underneath: an inverted index with TF-IDF ranking, and a force simulation (repulsion + springs + gravity) running in the browser.

![Nébula layered architecture](docs/architecture.svg)

## Features

- **Custom full-text search** — inverted index with TF-IDF scoring (it's not `Array.filter`); supports prefixes, is case/accent insensitive, and has incremental re-indexing.
- **Bidirectional links** — type `[[Note name]]` anywhere; if the note doesn't exist, a click creates it on the fly. Backlinks are calculated automatically.
- **Interactive connection graph** — layout calculated by a force simulation (Coulomb + Hooke + central gravity) written from scratch, animated frame by frame, with draggable nodes.
- **Command palette** (`Ctrl/Cmd+K`) — search notes and execute commands (new note, open graph, toggle theme, export backup) in one place, navigable by keyboard.
- **Local persistence** — everything saved in IndexedDB, behind a repository pattern; works 100% offline, no backend.
- **Autosave with debounce** and status indicator ("Saving...", "Saved").
- **Light/dark theme**, with no flash on page reload.
- **Backup export/import** in `.json`.
- **Responsive** — sidebar turns into a drawer on small screens, editor stacks source/preview.
- Runs with interlinked sample data on first use — no empty screens.

## Running locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. No additional configuration, API key or backend is required — everything runs in the browser.

## Tests

```bash
npm run test        # watch mode
npm run test:run    # single run (what CI runs)
```

64 tests cover the `core/` layer and the `state/notesReducer` — pure TypeScript, no DOM. Another 7 test `isValidNote` (the guard used in backup import). And 6 test `useDebouncedCallback` with fake timers in jsdom: it's the hook behind autosave, and it has already hidden two real bugs (see below), so it earned the only hook test in the project — 71 in total. There are **no** full React component tests yet; see [Next steps](#next-steps).

## Architecture

The core (`src/core/`) doesn't import anything from React. Each layer only depends on the layer below — the interface is never imported by the core, the core is never imported by persistence.

```
src/
├── core/                    # Pure TypeScript, testable without DOM
│   ├── search/               InvertedIndex (TF-IDF) + tokenizer
│   ├── links/                 linkParser ([[wiki links]]) + graphBuilder
│   ├── graph/                 ForceSimulation (graph physics)
│   └── storage/               NoteRepository (interface) + IndexedDB / in-memory
├── state/                   # Bridge between core and React
│   ├── notesReducer.ts        pure reducer, tested without any repository
│   └── NotesContext.tsx       links reducer + repository + search index
├── hooks/                    useDebouncedCallback, useKeyboardShortcut, useTheme...
├── components/                Sidebar, Editor, CommandPalette, GraphView...
└── utils/                     markdown.ts (renderer), seedData.ts, id.ts
```

## Technical decisions

A summary of why each non-obvious piece exists — the goal was functional complexity, not decorative complexity.

- **TF-IDF from scratch, not a search lib.** An inverted index is the right data structure for this problem (search by term is `O(documents containing the term)`, not `O(total notes)`), and implementing it leaves the ranking logic (normalized frequency × inverse document frequency) completely transparent and testable.
- **Force simulation from scratch, in the spirit of d3-force.** Repulsion is `O(n²)` per frame — perfectly acceptable for the hundreds of notes a personal app has. A much larger graph would require spatial partitioning (quadtree / Barnes-Hut, the same technique d3-force uses underneath) — left documented as the obvious next step, rather than prematurely optimized.
- **Repository pattern for persistence.** `NoteRepository` is an interface; `IndexedDBNoteRepository` is the real implementation, `InMemoryNoteRepository` is used in tests. Swapping the persistence strategy (e.g., a REST backend in the future) means writing a new class, without touching anything else.
- **`key={note.id}` on `<Editor>`.** Switching notes forces React to completely unmount and remount the editor — this way local state starts clean on every switch, without re-syncing mid-typing every time the autosave itself writes the same note. It's the official React pattern to "reset state by identity", instead of a `useEffect` with arbitrary dependencies.
- **`useDebouncedCallback` flushes on unmount, not just `clearTimeout`.** The first version only canceled the pending timer on unmount — switching notes (or clicking a wikilink) less than 600ms after typing silently erased the last edit. Fixing just this, however, created a worse problem: the reducer automatically selected any note that was saved, so a late-arriving autosave *after* the user had already switched notes pulled the selection back — and if the note had been deleted in the meantime, it sprang back into existence. The final fix has three parts: `UPSERT_NOTE` got a `select` flag that defaults to `false` (only `createNote` explicitly requests selection); the hook now exposes `cancel()`, called before deletion; and unmount flushes the pending value instead of discarding it. All three ends have tests (`useDebouncedCallback.test.tsx`, with fake timers, and the new cases in `notesReducer.test.ts`).
- **Hand-rendered Markdown, escaped before transforming.** Text is sanitized (`<`, `>`, `&`...) before any markdown rule runs, so there is no leftover user HTML for `dangerouslySetInnerHTML` to execute — the order of operations is what guarantees safety, not a cleanup crew on top.
- **No stop words list in search.** Under TF-IDF, a term that appears in almost every document already drops to a weight (IDF) close to zero — maintaining it by hand would duplicate what the math already does, risking cutting out relevant short words.

## Available scripts

| Script             | Description                                  |
| ------------------ | --------------------------------------------- |
| `npm run dev`       | Development server (Vite)                     |
| `npm run build`     | Type-check (`tsc -b`) + production build      |
| `npm run preview`   | Serves production build locally               |
| `npm run lint`      | Lint (`oxlint`)                               |
| `npm run test`      | Tests in watch mode (Vitest)                  |
| `npm run test:run`  | Single run tests                              |

A CI workflow (`.github/workflows/ci.yml`) runs lint, tests, and build on every push/PR.

## Keyboard shortcuts

`Ctrl/Cmd+K` command palette · `Ctrl/Cmd+N` new note · `Ctrl/Cmd+G` open graph · `Ctrl/Cmd+Shift+L` toggle theme · `Esc` close panel

## Next steps

Things that were deliberately left out of scope, but would be the natural continuation:

- React component tests (`@testing-library/react` is already in the project; needs `fake-indexeddb` to render screens going through `NotesContext`)
- Barnes-Hut layout in force simulation for graphs with thousands of notes
- Synchronization with a backend (the `NoteRepository` interface was already designed with this in mind)
- Version history per note / undo-redo in editor

## License

[MIT](LICENSE) — use however you want, even as a base for your own project.

---

<sub>Built with React + TypeScript + Vite. No production dependencies other than React and icons (`lucide-react`) — search, graph, and markdown rendering are custom code. `@testing-library/react` and `jsdom` are only dev dependencies, for the autosave hook test.</sub>

---

# 🌌 Nébula — notas conectadas

Editor de notas em Markdown com **busca full-text**, **links bidirecionais** e um **grafo de conexões** animado — com o motor de busca e a simulação física do grafo escritos do zero, sem bibliotecas prontas.

Não é mais um clone de to-do list. É um app do dia a dia (qualquer pessoa entende "notas conectadas" em 5 segundos) com profundidade técnica real por baixo: um índice invertido com ranqueamento TF-IDF, e uma simulação de forças (repulsão + molas + gravidade) rodando no navegador.

![Arquitetura em camadas do Nébula](docs/architecture.svg)

## Funcionalidades

- **Busca full-text própria** — índice invertido com pontuação TF-IDF (não é `Array.filter`); suporta prefixo, é insensível a maiúsculas/acentos, e reindexação incremental.
- **Links bidirecionais** — escreva `[[Nome da nota]]` em qualquer lugar; se a nota não existir, um clique cria ela na hora. Backlinks são calculados automaticamente.
- **Grafo de conexões interativo** — layout calculado por uma simulação de forças (Coulomb + Hooke + gravidade central) escrita do zero, animada quadro a quadro, com nós arrastáveis.
- **Paleta de comandos** (`Ctrl/Cmd+K`) — busca notas e executa comandos (nova nota, abrir grafo, alternar tema, exportar backup) num só lugar, navegável pelo teclado.
- **Persistência local** — tudo salvo em IndexedDB, por trás de um repository pattern; funciona 100% offline, sem backend.
- **Autosave com debounce** e indicador de status ("Salvando...", "Salvo").
- **Tema claro/escuro**, sem flash ao recarregar a página.
- **Export/import de backup** em `.json`.
- **Responsivo** — barra lateral vira um drawer em telas pequenas, editor empilha origem/preview.
- Roda com dados de exemplo interligados no primeiro uso — nada de tela vazia.

## Rodando localmente

Requer Node.js 20+.

```bash
npm install
npm run dev
```

Abra `http://localhost:5173`. Nenhuma configuração adicional, chave de API ou backend é necessária — tudo roda no navegador.

## Testes

```bash
npm run test        # modo watch
npm run test:run    # execução única (o que a CI roda)
```

64 testes cobrem a camada `core/` e o `state/notesReducer` — TypeScript puro, sem DOM. Mais 7 testam `isValidNote` (o guard usado na importação de backup). E 6 testam `useDebouncedCallback` com timers falsos em jsdom: é o hook por trás do autosave, e ele já escondeu dois bugs reais (veja abaixo), então ganhou o único teste de hook do projeto — 71 no total. Ainda **não** há testes de componentes React completos; veja [Próximos passos](#próximos-passos).

## Arquitetura

O núcleo (`src/core/`) não importa nada de React. Cada camada só depende da camada abaixo — a interface nunca é importada pelo núcleo, o núcleo nunca é importado pela persistência.

```
src/
├── core/                    # TypeScript puro, testável sem DOM
│   ├── search/               InvertedIndex (TF-IDF) + tokenizer
│   ├── links/                 linkParser ([[wiki links]]) + graphBuilder
│   ├── graph/                 ForceSimulation (física do grafo)
│   └── storage/               NoteRepository (interface) + IndexedDB / in-memory
├── state/                   # Ponte entre o núcleo e o React
│   ├── notesReducer.ts        reducer puro, testado sem repositório algum
│   └── NotesContext.tsx       liga reducer + repositório + índice de busca
├── hooks/                    useDebouncedCallback, useKeyboardShortcut, useTheme...
├── components/                Sidebar, Editor, CommandPalette, GraphView...
└── utils/                     markdown.ts (renderer), seedData.ts, id.ts
```

## Decisões técnicas

Um resumo do porquê de cada peça não-óbvia — o objetivo era complexidade com função, não complexidade decorativa.

- **TF-IDF do zero, não uma lib de busca.** Um índice invertido é a estrutura de dados certa para esse problema (busca por termo é `O(documentos que contêm o termo)`, não `O(total de notas)`), e implementá-lo deixa a lógica de ranqueamento (frequência normalizada × peso logarítmico inverso) totalmente transparente e testável.
- **Simulação de forças do zero, no espírito do d3-force.** Repulsão é `O(n²)` por quadro — plenamente aceitável para as centenas de notas que um app pessoal tem. Um grafo bem maior pediria uma partição espacial (quadtree / Barnes-Hut, a mesma técnica que o d3-force usa por baixo) — deixado documentado como o próximo passo óbvio, em vez de otimizado prematuramente.
- **Repository pattern para persistência.** `NoteRepository` é uma interface; `IndexedDBNoteRepository` é a implementação real, `InMemoryNoteRepository` é usada nos testes. Trocar a estratégia de persistência (ex.: um backend REST no futuro) significa escrever uma nova classe, sem tocar em mais nada.
- **`key={note.id}` no `<Editor>`.** Trocar de nota força o React a desmontar e remontar o editor por completo — assim o estado local começa limpo a cada troca, sem re-sincronizar no meio de uma digitação toda vez que o próprio autosave grava a mesma nota. É o padrão oficial do React para "resetar estado por identidade", em vez de um `useEffect` com dependências arbitrárias.
- **`useDebouncedCallback` faz *flush* no unmount, não só `clearTimeout`.** A primeira versão só cancelava o timer pendente ao desmontar — trocar de nota (ou clicar num wikilink) a menos de 600ms de ter digitado apagava silenciosamente a última edição. Corrigir só isso, porém, criava um problema pior: o reducer selecionava automaticamente qualquer nota que fosse salva, então um autosave chegando atrasado *depois* de o usuário já ter trocado de nota puxava a seleção de volta — e se a nota tivesse sido excluída nesse meio-tempo, ela voltava a existir. A correção final tem três partes: `UPSERT_NOTE` ganhou uma flag `select` que por padrão é `false` (só `createNote` pede seleção explicitamente); o hook agora expõe `cancel()`, chamado antes de excluir; e o unmount faz *flush* do valor pendente em vez de descartá-lo. As três pontas têm teste (`useDebouncedCallback.test.tsx`, com timers falsos, e os casos novos em `notesReducer.test.ts`).
- **Markdown renderizado à mão, com escape antes de transformar.** O texto é sanitizado (`<`, `>`, `&`...) antes de qualquer regra de markdown rodar, então não existe HTML de usuário sobrando para o `dangerouslySetInnerHTML` executar — a ordem das operações é o que garante a segurança, não uma faxineira por cima.
- **Sem lista de stop words na busca.** Sob TF-IDF, um termo que aparece em quase todo documento já cai para um peso (IDF) próximo de zero — mantê-lo à mão duplicaria o que a matemática já faz, arriscando cortar palavras curtas relevantes.

## Scripts disponíveis

| Script             | Descrição                                  |
| ------------------ | ------------------------------------------- |
| `npm run dev`       | Servidor de desenvolvimento (Vite)          |
| `npm run build`     | Type-check (`tsc -b`) + build de produção   |
| `npm run preview`   | Serve o build de produção localmente        |
| `npm run lint`      | Lint (`oxlint`)                             |
| `npm run test`      | Testes em modo watch (Vitest)               |
| `npm run test:run`  | Testes em execução única                    |

Um workflow de CI (`.github/workflows/ci.yml`) roda lint, testes e build a cada push/PR.

## Atalhos de teclado

`Ctrl/Cmd+K` paleta de comandos · `Ctrl/Cmd+N` nova nota · `Ctrl/Cmd+G` abrir grafo · `Ctrl/Cmd+Shift+L` alternar tema · `Esc` fechar painel

## Próximos passos

Coisas que ficaram deliberadamente de fora do escopo, mas seriam a continuação natural:

- Testes de componentes React (`@testing-library/react` já está no projeto; falta `fake-indexeddb` para renderizar telas que passam por `NotesContext`)
- Layout Barnes-Hut na simulação de forças para grafos com milhares de notas
- Sincronização com um backend (a interface `NoteRepository` já foi desenhada pensando nisso)
- Histórico de versões por nota / undo-redo no editor

## Licença

[MIT](LICENSE) — use como quiser, inclusive como base para o seu próprio projeto.

---

<sub>Construído com React + TypeScript + Vite. Nenhuma dependência de produção além de React e ícones (`lucide-react`) — a busca, o grafo e a renderização de markdown são código próprio. `@testing-library/react` e `jsdom` entram só como dependências de desenvolvimento, para o teste do hook de autosave.</sub>
