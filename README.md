# X Glassmorphism

Extensão simples para o X (Twitter) que aplica:

- Imagem de fundo personalizada **ou** papel de parede HTML animado
- Cards e sidebars transparentes com blur
- Controle de cor e opacidade do texto e do overlay

Tudo roda localmente no seu navegador. Nenhum dado é enviado para fora.

> **Nota:** A extensão foi testada e funciona melhor com o **tema escuro** do X. No tema claro podem ocorrer inconsistências de interface.

## Instalação

### Opção recomendada: Carregar descompactado

1. Baixe ou clone este repositório.
2. Abra o Chrome e vá em `chrome://extensions/`
3. Ative o **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta desta extensão.
6. Pronto. Abra o x.com e clique no ícone da extensão para configurar.

### Sobre arquivo .crx

Arquivos `.crx` podem ser gerados pelo Chrome (botão “Empacotar extensão” em `chrome://extensions/`), mas a instalação de `.crx` de fontes não oficiais é restrita na maioria dos navegadores modernos. Por isso a forma mais confiável de compartilhar é pelo código-fonte + “Carregar sem compactação”.

## Como usar

1. Clique no ícone da extensão (ou abra as Opções).
2. **Imagem**: selecione um arquivo local ou cole uma URL.
3. **Papel de parede animado**: nas Opções, escolha o modo **Animated** e selecione um dos papéis de parede HTML embutidos (hexágonos, chuva, ondas, quadrados) ou importe o seu próprio `.html` auto-contido (também aceita GIF e MP4/WebM). O HTML roda numa página isolada (sandbox), nunca dentro do X.
4. Ajuste opacidade dos cards, sidebar, navegação e cor do texto.
5. As mudanças aplicam na hora nas abas do X.

A imagem ou o HTML fica salvo apenas no seu navegador (não é enviado para lugar nenhum).

### Dicas para HTML wallpapers

- O arquivo precisa ser auto-contido: CSS e JS inline; imagens como `data:` URLs. Rede, `eval` e recursos externos ficam bloqueados.
- A animação é pausada com a aba oculta e (opcional) quando o sistema pede movimento reduzido; dá para limitar a 30 ou 15 FPS.
- O iframe tem `pointer-events: none`, então não interfere com a interação no X.
- Detalhes técnicos: `HTML_WALLPAPERS.md`.

## Permissões

- `storage`: salva suas configurações.
- Acesso a `x.com` e `twitter.com`: para aplicar os estilos.

## Licença

MIT
