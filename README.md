# BS Camisetas — cotação de frete no carrinho

Esta versão mantém a página original da BS Camisetas e adiciona o cálculo de frete no carrinho.

## Arquivos
- `public/`: site publicado (HTML, CSS, JavaScript e imagens).
- `netlify/functions/calcular-frete.js`: chamada segura à API SuperFrete.
- `netlify.toml`: configura a pasta publicada e a pasta das Functions.

## Variáveis de ambiente no Netlify
No projeto `bscamisetas`, abra **Project configuration > Environment variables** e cadastre:

1. `SUPERFRETE_TOKEN`: cole o token do ambiente Sandbox.
2. `SUPERFRETE_USER_AGENT`: informe a identificação da loja no formato `BS-Camisetas/1.0 (seu-email-de-contato)`.

O e-mail deve ser um endereço real para contato técnico. Não coloque o token no HTML, no `script.js` nem em arquivos públicos. As variáveis devem estar disponíveis para Functions. Depois de cadastrá-las, faça um novo deploy.

## Cotação configurada nesta versão
- Ambiente: Sandbox (`https://sandbox.superfrete.com`).
- CEP de origem: `41720-020`.
- CEP de destino: digitado pelo cliente no carrinho.
- Pacote fixo: 10 cm (altura) × 20 cm (largura) × 30 cm (comprimento), peso de 1 kg.
- Serviços consultados: `1,2,17` (PAC, SEDEX e Mini Envios).

**Atenção sobre quantidade:** a cotação usa um pacote fixo de 1 kg e dimensões 10 × 20 × 30 cm, independentemente da quantidade de camisetas no carrinho. Isso serve para validar a integração, mas antes de produção precisamos confirmar o peso e as medidas reais de um pedido com uma ou mais camisetas. A API também permite cotar com `products`, calculando a embalagem a partir dos dados unitários de cada produto.

## Publicar no Netlify
Como este projeto usa uma Netlify Function, publique com o Netlify CLI ou conecte o projeto a um repositório Git. O simples envio da pasta `public` publica apenas o site estático e não é suficiente para ativar a função.

Com Node.js instalado:
1. Extraia o ZIP.
2. Abra o terminal na pasta `bscamisetas-frete`.
3. Execute `npx netlify login`.
4. Execute `npx netlify link` e selecione o site existente `bscamisetas` (o endereço `bscamisetas.netlify.app`).
5. Cadastre as duas variáveis de ambiente no painel do Netlify.
6. Execute `npx netlify deploy --prod`.

A função ficará disponível em `/.netlify/functions/calcular-frete`.

## Teste
Abra o site, adicione uma camiseta ao carrinho, informe um CEP de destino e clique em **Calcular**. Selecione uma modalidade para somar o frete ao total.

O botão de checkout continua sendo apenas um placeholder nesta etapa; ainda não existe pagamento nem criação de pedido.
