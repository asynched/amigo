# amigo

Companheiro virtual pixel art estilo Tamagotchi / Game Boy Color, construído como um **PWA 100% local e offline-first** em formato celular com SvelteKit.

---

## Recursos

- **5 espécies customizáveis**: **Cachorro**, **Gato**, **Raposa**, **Sapo** e **Abelha**, cada uma com sprites pixel art `24×24` e 6 expressões animadas (`idle1`, `idle2`, `happy`, `sleep`, `sad`, `eat`).
- **Customização em camadas**:
  - 4 slots de guarda-roupa (`hat`, `face`, `body`, `extra`) com ajuste fino por espécie.
  - Paletas de cores desbloqueáveis (incluindo *Portátil 1989*, *Algodão Doce*, *Sombra Neon*, etc.).
  - 5 cenários/quartos pixel art com variação automática de dia e noite (modo dormir).
- **Simulação Cozy em tempo real**: Fome, Alegria, Energia e Higiene decaem ao longo do tempo (inclusive offline via timestamp) com sujeirinhas clicáveis no cenário. O pet nunca morre — basta cuidar dele para animar de novo.
- **Progressão com Níveis e Lojinha**: Ganhe moedas e XP cuidando e jogando para subir de nível e desbloquear roupas, cores e cenários (com pré-visualização ao vivo antes de comprar).
- **3 Minigames Retrô**: *Pega-Petisco*, *Pedra, Papel e Tesoura* e *Memória Pixel*.
- **Áudio 8-bit e Vibração Tátil**: Efeitos sonoros sintetizados via Web Audio API + `navigator.vibrate`, com botão de mudo no topo.
- **PWA Offline-First & Backup Local**: Service Worker pré-cacheado, instalável na tela inicial e exportação/importação de save em JSON nas configurações.

---

## Telas do App

| Onboarding | Casa (Cuidados) | Closet |
| :---: | :---: | :---: |
| <img src="docs/screenshots/01-onboarding.png" width="220" alt="Tela de Onboarding" /> | <img src="docs/screenshots/02-casa.png" width="220" alt="Tela Casa e Cuidados" /> | <img src="docs/screenshots/03-closet.png" width="220" alt="Tela Closet" /> |

| Loja (Prévia ao vivo) | Jogar (Minigames) |
| :---: | :---: |
| <img src="docs/screenshots/04-loja.png" width="220" alt="Tela da Loja com pré-visualização" /> | <img src="docs/screenshots/05-jogar.png" width="220" alt="Hub de Minigames" /> |

---

## Tecnologias

- [SvelteKit](https://svelte.dev/docs/kit) (Svelte 5 + TypeScript)
- [Bun](https://bun.sh/)
- CSS puro modular + `@fontsource/pixelify-sans` e `@fontsource/silkscreen`
- `@sveltejs/adapter-static` + Service Worker nativo

---

## Como rodar localmente

```bash
# Instalar dependências
bun install

# Rodar servidor de desenvolvimento
bun run dev

# Rodar exposto na rede local (para testar no celular pelo mesmo Wi-Fi)
bun run dev -- --host

# Rodar testes unitários
bun test

# Verificação de tipos e Svelte
bun run check

# Gerar build estático PWA em build/
bun run build
```
