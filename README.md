# VE Shop: como colocar o site no ar

Este guia é para fazer tudo pelo navegador, sem programa e sem terminal.

Resumo do que vai acontecer:
1. Você cria uma conta grátis no GitHub. O GitHub guarda os arquivos do site e deixa ele no ar de graça.
2. Você envia a pasta do site para lá.
3. Todo dia, sozinho, o GitHub busca os produtos e atualiza os preços.
4. Você compra um endereço .com (cerca de US$ 11 por ano) e liga ele ao site.

Palavras que aparecem no guia:
* **Repositório**: a "pasta" do seu projeto dentro do GitHub.
* **Commit**: salvar uma alteração no GitHub. Sempre que aparecer o botão verde "Commit changes", é só clicar para salvar.
* **Actions**: tarefas automáticas que o GitHub executa (atualizar produtos e publicar o site).
* **Pages**: o serviço do GitHub que deixa o site visível na internet.
* **DNS**: a "lista telefônica" da internet. É onde você diz que o seu endereço .com aponta para o site.

---

## Parte A. Criar a conta no GitHub

1. Entre em https://github.com/signup
2. Coloque seu e-mail, crie uma senha e escolha um nome de usuário. Exemplo: `veshoppy`. Esse nome aparece no endereço provisório do site, então escolha algo da loja.
3. Confirme o código que chega no seu e-mail.
4. Quando perguntar o plano, fique no **Free** (grátis).

Anote o nome de usuário. Neste guia ele aparece como `SEU-USUARIO`.

---

## Parte B. Criar o repositório e enviar os arquivos

### B1. Criar o repositório
1. No canto de cima, clique no **+** e em **New repository**.
2. Em **Repository name**, escreva: `veshop`
3. Marque **Public** (público). No plano grátis, o site só fica no ar se o repositório for público. Público quer dizer que qualquer pessoa pode ver os arquivos do site. Não há senha nem dado de cliente neles.
4. Marque **Add a README file**.
5. Clique em **Create repository**.

### B2. Enviar as pastas do site
1. Dentro do repositório, clique em **Add file** e depois em **Upload files**.
2. Abra no seu computador a pasta `veshop` que você recebeu.
3. Selecione as pastas `site`, `scraper` e `docs` e o arquivo `README.md`. Arraste tudo para a página do GitHub.
4. Espere a lista de arquivos terminar de carregar.
5. Lá embaixo, clique em **Commit changes**.

### B3. Enviar a pasta .github (muito importante)
A pasta `.github` tem as tarefas automáticas. Sem ela, os produtos não atualizam e o site não publica.

O nome começa com ponto. Por isso o Windows e o Mac costumam esconder essa pasta, e ao arrastar ela pode não ir junto. O jeito seguro é criar os arquivos direto no site do GitHub:

1. No repositório, clique em **Add file** e depois em **Create new file**.
2. No campo do nome, digite exatamente:
   `.github/workflows/atualizar-produtos.yml`
   Ao digitar cada barra `/`, o GitHub cria a pasta sozinho. Isso é normal.
3. No seu computador, abra o arquivo `veshop/.github/workflows/atualizar-produtos.yml` com o Bloco de Notas (no Mac, TextEdit).
   Se não achar a pasta `.github`: no Windows, no Explorador de Arquivos, clique em **Exibir** e marque **Itens ocultos**. No Mac, aperte ao mesmo tempo **Command + Shift + .** (ponto).
4. Copie todo o conteúdo (Ctrl+A e Ctrl+C) e cole na área grande do GitHub (Ctrl+V).
5. Clique em **Commit changes** e de novo em **Commit changes** na janela que abrir.
6. Repita os passos 1 a 5 para o segundo arquivo:
   nome: `.github/workflows/publicar-site.yml`
   conteúdo: o arquivo `veshop/.github/workflows/publicar-site.yml`

Confira: na página inicial do repositório devem aparecer as pastas `.github`, `docs`, `scraper` e `site`.

### B4. Dar permissão para a atualização salvar os produtos
1. No repositório, clique em **Settings** (engrenagem, no menu de cima).
2. No menu da esquerda, clique em **Actions** e depois em **General**.
3. Desça até **Workflow permissions**.
4. Marque **Read and write permissions** e clique em **Save**.

---

## Parte C. Ligar o site (GitHub Pages)

O GitHub Pages, sozinho, só publica a raiz do repositório ou uma pasta chamada `docs`. Nosso site está na pasta `site`. Por isso usamos a tarefa `publicar-site.yml`, que pega a pasta `site` e publica.

1. Clique em **Settings** e, no menu da esquerda, em **Pages**.
2. Em **Build and deployment**, no campo **Source**, escolha **GitHub Actions**.
3. Pronto. Não precisa escolher modelo nenhum que o GitHub sugerir.

A partir de agora, toda vez que você salvar (commit) qualquer alteração, o site é publicado de novo em 1 ou 2 minutos.

Endereço provisório do site: `https://SEU-USUARIO.github.io/veshop/`

---

## Parte D. Rodar a primeira atualização de produtos

A atualização roda sozinha todo dia. Na primeira vez, rode à mão:

1. Clique na aba **Actions** (menu de cima do repositório).
2. Se aparecer um botão verde dizendo que as Actions estão desativadas, clique para ativar.
3. Na esquerda, clique em **Atualizar produtos**.
4. À direita, clique em **Run workflow** e depois no botão verde **Run workflow**.
5. Espere. Aparece uma bolinha amarela (rodando). Quando terminar:
   * **Sinal verde ✓**: deu certo. Em seguida roda sozinho o **Publicar site**. Quando ele também ficar verde, abra o endereço do site.
   * **X vermelho**: deu erro. Veja a Parte G.

Observação: se o repositório ficar 60 dias sem nenhuma alteração, o GitHub desliga a atualização diária. Como a atualização salva os produtos todo dia, isso normalmente não acontece. Se acontecer, entre em **Actions**, clique em **Atualizar produtos** e no botão **Enable workflow**.

---

## Parte E. Mudar cotação, acréscimo e WhatsApp

Tudo fica no arquivo `site/data/config.json`.

1. No repositório, clique na pasta `site`, depois em `data`, depois em `config.json`.
2. Clique no **lápis** (Edit this file), no canto direito.
3. Altere só os números ou textos entre aspas. Não apague as aspas, os dois pontos, as vírgulas nem as chaves `{ }`.
4. Clique em **Commit changes** e de novo em **Commit changes**.
5. Em 1 ou 2 minutos o site mostra os novos valores. Se não mudar, recarregue a página do site (no celular, feche e abra de novo).

O que é cada campo:

| Campo | O que é | Exemplo |
|---|---|---|
| `"cotacao"` | Quantos reais vale 1 dólar para a loja | `6` ou `5.85` |
| `"acrescimo_usd"` | Quantos dólares somar no preço de cada produto | `3` |
| `"whatsapp"` | Número que recebe os pedidos. Só números, com código do país (595 = Paraguai), sem espaço, sem + e sem traço | `"595995660324"` |
| `"loja"` | Nome da loja que aparece no site | `"VE Shop"` |
| `"cidade"` | Cidade que aparece no site | `"Ciudad del Este, Paraguai"` |
| `"instagram"` | Seu usuário do Instagram, ou vazio `""` | `"veshop"` |
| `"arredondar_reais"` | Regra de arredondamento do preço em reais. Se não tiver certeza, deixe como está | `0` |

Atenção: use **ponto** para casas decimais (`5.85`), não vírgula.

Se o site ficar em branco depois de uma alteração, provavelmente faltou uma aspa ou vírgula. Abra o arquivo de novo, clique em **History** (histórico) e veja o que mudou, ou me mande o conteúdo do arquivo.

---

## Parte F. Ligar o seu domínio .com

Veja a comparação de preços em `docs/dominio.md`. Recomendação: comprar na **Porkbun** (cerca de US$ 11 por ano, sem aumento na renovação).

### F1. Comprar o domínio
1. Entre em https://porkbun.com e crie uma conta.
2. Na busca, digite o nome desejado. Sugestões: `veshopstore.com`, `veshoppy.com`, `veshopparaguay.com`, `veshopperfumes.com`. (`veshop.com` já tem dono.)
3. Escolha o .com, coloque no carrinho e pague com cartão internacional.
4. Na compra, deixe ligada a proteção de dados do dono (WHOIS privacy). Na Porkbun ela é grátis.

### F2. Apontar o domínio para o site (na Porkbun)
1. Na Porkbun, clique em **Account** e depois em **Domain Management**.
2. Ao lado do seu domínio, clique em **DNS**.
3. **Apague** os registros que já vêm prontos (costumam ser do tipo ALIAS, CNAME ou A apontando para a página de "domínio estacionado" da Porkbun).
4. Crie estes 5 registros, um de cada vez. Em **Host**, deixe vazio quando estiver escrito "vazio".

| Type (tipo) | Host | Answer (resposta) |
|---|---|---|
| A | vazio | `185.199.108.153` |
| A | vazio | `185.199.109.153` |
| A | vazio | `185.199.110.153` |
| A | vazio | `185.199.111.153` |
| CNAME | `www` | `SEU-USUARIO.github.io` |

No CNAME, coloque o seu usuário do GitHub, sem `/veshop` no final.

### F3. Avisar o GitHub qual é o domínio
1. No GitHub, vá em **Settings** e depois em **Pages**.
2. Em **Custom domain**, digite o domínio. Exemplo: `veshopstore.com`. Clique em **Save**.
3. O GitHub confere o DNS. Pode levar de alguns minutos até 24 horas para ficar verde.
4. Quando liberar, marque **Enforce HTTPS**. Isso coloca o cadeado de site seguro. Essa opção também pode levar até 24 horas para aparecer.

Não precisa criar arquivo CNAME. Como a publicação é feita pela tarefa `publicar-site.yml`, o GitHub guarda o domínio na própria tela de Pages.

Depois disso, o site abre em `https://seudominio.com` e também em `https://www.seudominio.com`.

### Se você comprar na Cloudflare em vez da Porkbun
Os 5 registros são os mesmos. Na tela de DNS da Cloudflare, em cada registro, deixe a nuvem **cinza** ("DNS only"), e não laranja. Com a nuvem laranja, o cadeado do HTTPS do GitHub pode não funcionar.

---

## Parte G. Se a atualização falhar

1. Abra a aba **Actions**.
2. Clique na linha com **X vermelho**.
3. Clique no quadro com X vermelho (o nome da tarefa) e depois na etapa marcada em vermelho. Abre um texto com o erro.
4. Tire um print da tela ou copie esse texto e me mande aqui no chat.

Enquanto isso, o site continua no ar com os últimos produtos que deram certo. Nada some.

Para tentar de novo, clique em **Re-run jobs** (canto de cima, à direita) e em **Re-run failed jobs**.

---

## Observação sobre a hospedagem grátis

As regras do GitHub Pages dizem que ele não é para hospedar de graça loja virtual focada em vendas. Este site é um catálogo: não recebe pagamento nem senha, e o pedido vai para o WhatsApp. Mesmo assim, se um dia o GitHub reclamar, dá para mudar o site para outro serviço grátis e continuar com o mesmo domínio.
