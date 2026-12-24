# Calculadora Mercado Livre (2026)

Aplicativo web profissional em HTML, CSS e JavaScript para calcular lucro líquido, margem, ROI, preço mínimo (ponto de equilíbrio), tarifas e frete no Mercado Livre, com importador em massa e comparador completo de concorrentes.

## Funcionalidades

- **Seletor de categorias com busca (18 categorias)**: *bottom sheet* responsivo no celular e modal no computador, exibindo as alíquotas de **Clássico** e **Premium**.
- **Parâmetros de envio opcionais (marcar/desmarcar)**: **Modalidade de Envio**, **Faixa de Peso** e **Frete Grátis** só entram na conta quando marcados pelo usuário.
- **Resumo financeiro em tempo real**: lucro líquido, margem líquida, ROI sobre o custo, preço mínimo para não ter prejuízo, barra visual de composição do preço e extrato detalhado.
- **Barra fixa de lucro no celular**: acompanha o lucro líquido e a margem enquanto você ajusta os valores.
- **Importador em massa e comparador de concorrentes (100% gratuito)**:
  - Atalhos diretos para abrir a busca no Mercado Livre já filtrada (*Mais relevantes*, *Menor preço*, *Envio Full* e *Frete grátis*).
  - **Importação de página salva (`.html` / `.mhtml`)**: funciona tanto no computador (`Ctrl+S`) quanto no Chrome do celular (*menu ⋮ → Download*), extraindo todos os anúncios da busca de uma vez com preço atual, link, **Premium (sem juros)** vs **Clássico**, **Full** e **Frete grátis**.
  - **Colagem em massa de texto (`Ctrl+A` → `Ctrl+C`)** e cadastro manual opcional.
  - Painel de mercado com **menor preço**, **preço médio**, **maior preço**, filtros rápidos (*Full*, *Frete grátis*, *Premium*, *Clássico* e *Lucrativos*) e simulação automática de lucro/margem em cada anúncio concorrente.
- **Salvamento automático e suporte a PWA**: guarda o último cálculo e os concorrentes no `localStorage` e inclui `manifest.json` e ícone para adicionar à tela inicial do celular.

## Como usar

Acesse diretamente pela página publicada no GitHub Pages:
https://ralmeida433-cell.github.io/calculadora-mercado-livre/
