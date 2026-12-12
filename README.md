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
3. **Papel de parede HTML animado**: nas Opções, envie um arquivo `.html` auto-contido (com CSS/JS embutidos). Ele será exibido em um iframe de fundo em tela cheia.
4. Ajuste opacidade dos cards, sidebar, navegação e cor do texto.
5. As mudanças aplicam na hora nas abas do X.

A imagem ou o HTML fica salvo apenas no seu navegador (não é enviado para lugar nenhum).

### Dicas para HTML wallpapers

- Prefira arquivos auto-contidos (CSS e JS inline ou em data URLs).
- Recursos externos com caminhos relativos podem não carregar dentro do iframe.
- O iframe tem `pointer-events: none`, então não interfere com a interação no X.

## Permissões

- `storage`: salva suas configurações.
- Acesso a `x.com` e `twitter.com`: para aplicar os estilos.

## Licença

MIT
