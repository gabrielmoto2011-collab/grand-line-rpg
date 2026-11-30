# Grand Line VTT

Mesa virtual em português para narrar e jogar RPG com uma tripulação.

## Abrir a mesa

- Abra `index.html` no navegador para experimentar a demonstração. Ela começa com uma tempestade, duas fichas fictícias e um NPC.
- Para jogar com pessoas em outros aparelhos, hospede esta pasta como site estático em HTTPS. O mestre cria a mesa e compartilha o convite. A comunicação ao vivo usa PeerJS e WebRTC, e a mesa continua aberta enquanto o navegador do mestre estiver conectado.
- Ao entrar pelo convite, cada pessoa escolhe **Player** (entra na tripulação e ocupa vaga) ou **Observador** (acompanha a sessão sem ocupar vaga nem participar da ordem de turnos). A lista de observadores fica visível na mesa.
- Cenas preparadas, roteiro e diário são guardados no navegador. O histórico público, a rodada e as fichas da mesa pertencem à sessão atual.

## Comandos do mestre

- Publique cenas, altere o clima e dispare efeitos para a tripulação. Guarde cenas pelo botão de marcador e use o seletor para carregá-las antes de publicar.
- Use **Próximo turno** para passar pelas fichas aptas e avançar a rodada quando a fila voltar ao início. Você também pode pausar as rolagens, permitir que todos rolem ou escolher quem pode rolar na aba **Dados**.
- Edite vida, recompensa e estados em **Fichas**, gerencie adversários em **NPCs** e envie imagens em **Mídia**. O histórico de atividade registra as cenas, os turnos e as rolagens públicas. A rolagem secreta aparece apenas para o mestre.

## Desenvolvimento

O site abre diretamente no navegador, sem etapa de compilação para jogar. Para atualizar o CSS de utilidades após alterar as classes em `index.html`, rode na raiz do repositório:

```sh
npx tailwindcss@3.4.17 --config tailwind.config.cjs --content index.html --output utilitarios.css --minify
```

### Arte de abertura

`rota-do-amanhecer.png` foi criada com a ferramenta de geração de imagens integrada.

> Use case: stylized-concept. Asset type: cinematic hero for an original pirate tabletop RPG website. A lone 18th-century brig with weathered cream sails sailing out past huge misty emerald limestone sea stacks toward an amber sunrise, with seabirds, layered turquoise ocean, drifting sea fog and reef reflections. The ship sits around 56% across and 42% down; dramatic calm, a feeling of setting sail. Wide 16:9 movie composition designed to retain the ship and island silhouettes when center-cropped to a 4:5 viewport. Keep the lower third atmospheric and somewhat darker where UI text will sit. Fine-grained painted realism, geometric dark cliffs framing vivid turquoise water, pale gold sunlight, premium adventure-game key art. No logos, no typography, no branded ship, no recognizable characters.
